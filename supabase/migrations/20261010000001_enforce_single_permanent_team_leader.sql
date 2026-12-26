-- Migration: 20261010000001_enforce_single_permanent_team_leader.sql
-- Description: Enforce that each team has strictly at most 1 Team Leader, who is permanently bound and non-transferable.

-- 1. Add is_leader column to team_members
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS is_leader BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Backfill existing leaders from teams.leader_id -> profiles.email
UPDATE team_members tm
SET is_leader = TRUE
FROM teams t, profiles p
WHERE tm.team_id = t.id 
  AND t.leader_id = p.id 
  AND LOWER(TRIM(tm.email)) = LOWER(TRIM(p.email));

-- 3. Fallback for any team where is_leader is still false: mark first member or role_title matching leader
UPDATE team_members tm
SET is_leader = TRUE
WHERE (tm.role_title ILIKE '%leader%')
  AND NOT EXISTS (
    SELECT 1 FROM team_members tm2 
    WHERE tm2.team_id = tm.team_id AND tm2.is_leader = TRUE
  );

-- 4. Unique partial index enforcing strictly 1 leader per team
CREATE UNIQUE INDEX IF NOT EXISTS uq_team_single_leader 
ON team_members (team_id) 
WHERE (is_leader = TRUE);

-- 5. Trigger guarding team leader rows against transfer, deletion, or demotion
CREATE OR REPLACE FUNCTION fn_trigger_guard_team_leader()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- Guard 1: Prevent transferring a leader to another team
    IF TG_OP = 'UPDATE' THEN
        IF OLD.is_leader = TRUE AND NEW.team_id <> OLD.team_id THEN
            RAISE EXCEPTION 'Cannot transfer a Team Leader to another team. Leaders are permanently bound to their registered team.'
                USING ERRCODE = '22023';
        END IF;
        
        IF OLD.is_leader = TRUE AND NEW.is_leader = FALSE THEN
            RAISE EXCEPTION 'Cannot demote or remove the Team Leader role from a team.'
                USING ERRCODE = '22023';
        END IF;
    END IF;

    -- Guard 2: Prevent deleting a leader
    IF TG_OP = 'DELETE' THEN
        IF OLD.is_leader = TRUE THEN
            RAISE EXCEPTION 'Cannot delete the Team Leader from the team roster.'
                USING ERRCODE = '22023';
        END IF;
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_guard_team_leader ON team_members;
CREATE TRIGGER tr_guard_team_leader
BEFORE UPDATE OR DELETE ON team_members
FOR EACH ROW
EXECUTE FUNCTION fn_trigger_guard_team_leader();

-- 6. Hardened fn_move_team_member rejecting any attempt to move a leader
CREATE OR REPLACE FUNCTION fn_move_team_member(
    p_member_id UUID,
    p_source_team_id UUID,
    p_dest_team_id UUID
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_actor_id UUID;
    v_source_comp_id UUID;
    v_dest_comp_id UUID;
    v_source_status team_status;
    v_dest_status team_status;
    v_dest_count INT;
    v_max_team_size INT;
    v_member_exists BOOLEAN;
    v_is_leader BOOLEAN;
BEGIN
    v_actor_id := auth.uid();
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    IF p_source_team_id = p_dest_team_id THEN
        RAISE EXCEPTION 'Source and destination teams must be different' USING ERRCODE = '22023';
    END IF;

    PERFORM id FROM teams 
    WHERE id IN (p_source_team_id, p_dest_team_id)
    ORDER BY id
    FOR UPDATE;

    SELECT competition_id, status INTO v_source_comp_id, v_source_status 
    FROM teams WHERE id = p_source_team_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Source team not found' USING ERRCODE = 'P0002';
    END IF;

    SELECT competition_id, status INTO v_dest_comp_id, v_dest_status 
    FROM teams WHERE id = p_dest_team_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Destination team not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_source_comp_id <> v_dest_comp_id THEN
        RAISE EXCEPTION 'Source and destination teams must belong to the same competition' USING ERRCODE = '22023';
    END IF;

    IF v_dest_status IN ('disabled', 'rejected') THEN
        RAISE EXCEPTION 'Cannot move member to a % team', v_dest_status USING ERRCODE = '22023';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM competition_roles 
        WHERE user_id = v_actor_id 
          AND competition_id = v_dest_comp_id 
          AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Unauthorized: competition admin role required' USING ERRCODE = '42501';
    END IF;

    SELECT is_leader INTO v_is_leader 
    FROM team_members 
    WHERE id = p_member_id AND team_id = p_source_team_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member not found in source team' USING ERRCODE = 'P0002';
    END IF;

    IF v_is_leader THEN
        RAISE EXCEPTION 'Cannot move the Team Leader to another team. Leaders are permanently assigned to their team.' USING ERRCODE = '22023';
    END IF;

    SELECT max_members_per_team INTO v_max_team_size 
    FROM competition_settings WHERE competition_id = v_dest_comp_id;
    IF v_max_team_size IS NULL OR v_max_team_size <= 0 THEN
        v_max_team_size := 5;
    END IF;

    SELECT COUNT(*) INTO v_dest_count 
    FROM team_members WHERE team_id = p_dest_team_id;
    IF v_dest_count >= v_max_team_size THEN
        RAISE EXCEPTION 'Destination team is full (maximum % members)', v_max_team_size
            USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    UPDATE team_members 
    SET team_id = p_dest_team_id, updated_at = NOW()
    WHERE id = p_member_id AND team_id = p_source_team_id;

    INSERT INTO audit_logs (
        competition_id, actor_id, action, entity, entity_id, old_value, new_value
    ) VALUES (
        v_dest_comp_id, v_actor_id, 'MOVE_MEMBER', 'team_members', p_member_id::text,
        jsonb_build_object('team_id', p_source_team_id),
        jsonb_build_object('team_id', p_dest_team_id)
    );
END;
$$;

REVOKE ALL ON FUNCTION fn_move_team_member(UUID, UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION fn_move_team_member(UUID, UUID, UUID) TO authenticated;

-- 7. Hardened fn_register_team_leader with is_leader = true
CREATE OR REPLACE FUNCTION fn_register_team_leader(
    p_user_id UUID,
    p_competition_id UUID,
    p_full_name TEXT,
    p_team_name TEXT
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_email TEXT;
    v_reg_status registration_status;
    v_reg_deadline TIMESTAMPTZ;
    v_max_teams INT;
    v_current_teams INT;
    v_new_team_id UUID;
BEGIN
    SELECT email INTO v_user_email FROM auth.users WHERE id = p_user_id;
    IF v_user_email IS NULL THEN
        RAISE EXCEPTION 'Target user not found in auth.users' USING ERRCODE = 'P0002';
    END IF;

    SELECT registration_status, registration_deadline, max_teams 
    INTO v_reg_status, v_reg_deadline, v_max_teams
    FROM competition_settings 
    WHERE competition_id = p_competition_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Competition settings not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_reg_status <> 'open' THEN
        RAISE EXCEPTION 'Registration is currently %', v_reg_status USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    IF v_reg_deadline IS NOT NULL AND NOW() > v_reg_deadline THEN
        RAISE EXCEPTION 'Registration deadline has passed' USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    SELECT COUNT(*) INTO v_current_teams 
    FROM teams WHERE competition_id = p_competition_id;
    
    IF v_current_teams >= v_max_teams THEN
        RAISE EXCEPTION 'Competition team capacity reached (maximum % teams)', v_max_teams
            USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    IF EXISTS (
        SELECT 1 FROM teams 
        WHERE competition_id = p_competition_id 
          AND LOWER(TRIM(name)) = LOWER(TRIM(p_team_name))
    ) THEN
        RAISE EXCEPTION 'Team name "%" is already taken', p_team_name USING ERRCODE = '23505';
    END IF;

    IF EXISTS (
        SELECT 1 FROM teams 
        WHERE competition_id = p_competition_id AND leader_id = p_user_id
    ) THEN
        RAISE EXCEPTION 'User is already a leader in this competition' USING ERRCODE = '23505';
    END IF;

    INSERT INTO profiles (id, full_name, email, created_at)
    VALUES (p_user_id, TRIM(p_full_name), v_user_email, NOW())
    ON CONFLICT (id) DO UPDATE SET 
        full_name = EXCLUDED.full_name,
        email = EXCLUDED.email;

    INSERT INTO competition_roles (user_id, competition_id, role, created_at)
    VALUES (p_user_id, p_competition_id, 'leader', NOW())
    ON CONFLICT (competition_id, user_id, role) DO NOTHING;

    INSERT INTO teams (competition_id, name, leader_id, status, created_at)
    VALUES (p_competition_id, TRIM(p_team_name), p_user_id, 'pending', NOW())
    RETURNING id INTO v_new_team_id;

    INSERT INTO team_members (team_id, full_name, email, role_title, is_leader, created_at, updated_at)
    VALUES (v_new_team_id, TRIM(p_full_name), v_user_email, 'Team Leader', TRUE, NOW(), NOW());

    INSERT INTO audit_logs (
        competition_id, actor_id, action, entity, entity_id, old_value, new_value
    ) VALUES (
        p_competition_id, p_user_id, 'REGISTER_TEAM_LEADER', 'teams', v_new_team_id::text,
        NULL, jsonb_build_object('team_name', p_team_name, 'leader_id', p_user_id)
    );

    RETURN v_new_team_id;
END;
$$;

REVOKE ALL ON FUNCTION fn_register_team_leader(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION fn_register_team_leader(UUID, UUID, TEXT, TEXT) TO service_role;
