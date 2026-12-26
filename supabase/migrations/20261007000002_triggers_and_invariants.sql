-- Migration: 20261007000002_triggers_and_invariants.sql
-- Description: Database-level triggers enforcing capacity invariants and profile synchronization

-- 1. Secondary table-level capacity invariant trigger on team_members
-- Ensures that no direct INSERT or UPDATE can ever overfill a team beyond max_members_per_team
CREATE OR REPLACE FUNCTION fn_trigger_check_team_capacity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_comp_id UUID;
    v_max_members INT;
    v_current_count INT;
BEGIN
    -- Determine competition context
    SELECT competition_id INTO v_comp_id FROM teams WHERE id = NEW.team_id;
    IF v_comp_id IS NULL THEN
        RAISE EXCEPTION 'Target team % does not exist', NEW.team_id USING ERRCODE = 'P0002';
    END IF;

    -- Fetch max members limit from competition settings
    SELECT max_members_per_team INTO v_max_members 
    FROM competition_settings WHERE competition_id = v_comp_id;
    
    IF v_max_members IS NULL OR v_max_members <= 0 THEN
        v_max_members := 5; -- default fallback
    END IF;

    -- Count existing members in target team excluding the row itself on UPDATE
    SELECT COUNT(*) INTO v_current_count 
    FROM team_members 
    WHERE team_id = NEW.team_id 
      AND (TG_OP = 'INSERT' OR id <> NEW.id);

    IF v_current_count >= v_max_members THEN
        RAISE EXCEPTION 'Team capacity exceeded. Maximum allowed: % members', v_max_members
            USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_check_team_capacity ON team_members;
CREATE TRIGGER tr_check_team_capacity
BEFORE INSERT OR UPDATE ON team_members
FOR EACH ROW
EXECUTE FUNCTION fn_trigger_check_team_capacity();

-- 2. Profile synchronization trigger on auth.users creation
CREATE OR REPLACE FUNCTION fn_handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, avatar_url, created_at)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        NEW.email,
        NEW.raw_user_meta_data->>'avatar_url',
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = CASE 
            WHEN profiles.full_name IS NULL OR profiles.full_name = '' 
            THEN EXCLUDED.full_name 
            ELSE profiles.full_name 
        END;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION fn_handle_new_auth_user();

-- 3. Automatic updated_at trigger for team_members
CREATE OR REPLACE FUNCTION fn_update_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_team_members_updated_at ON team_members;
CREATE TRIGGER tr_team_members_updated_at
BEFORE UPDATE ON team_members
FOR EACH ROW
EXECUTE FUNCTION fn_update_timestamp();
