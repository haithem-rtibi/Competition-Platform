-- Migration: 20261007000004_rpc_functions.sql
-- Description: Hardened atomic stored procedures and RPC functions

-- 1. Atomic member transfer between teams (Admin action)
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
BEGIN
    -- 1. Strictly derive actor identity from JWT
    v_actor_id := auth.uid();
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    -- 2. Reject source == destination
    IF p_source_team_id = p_dest_team_id THEN
        RAISE EXCEPTION 'Source and destination teams must be different' USING ERRCODE = '22023';
    END IF;

    -- 3. Deadlock prevention: Lock team rows in consistent UUID order
    PERFORM id FROM teams 
    WHERE id IN (p_source_team_id, p_dest_team_id)
    ORDER BY id
    FOR UPDATE;

    -- 4. Verify both teams exist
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

    -- 5. Verify source and destination belong to the same competition
    IF v_source_comp_id <> v_dest_comp_id THEN
        RAISE EXCEPTION 'Source and destination teams must belong to the same competition' USING ERRCODE = '22023';
    END IF;

    -- 6. Verify destination team is not disabled or rejected
    IF v_dest_status IN ('disabled', 'rejected') THEN
        RAISE EXCEPTION 'Cannot move member to a % team', v_dest_status USING ERRCODE = '22023';
    END IF;

    -- 7. Verify actor has admin role in this competition
    IF NOT EXISTS (
        SELECT 1 FROM competition_roles 
        WHERE user_id = v_actor_id 
          AND competition_id = v_dest_comp_id 
          AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Unauthorized: competition admin role required' USING ERRCODE = '42501';
    END IF;

    -- 8. Verify the member belongs to the source team
    SELECT EXISTS (
        SELECT 1 FROM team_members 
        WHERE id = p_member_id AND team_id = p_source_team_id
    ) INTO v_member_exists;
    IF NOT v_member_exists THEN
        RAISE EXCEPTION 'Member not found in source team' USING ERRCODE = 'P0002';
    END IF;

    -- 9. Load and validate max_members_per_team
    SELECT max_members_per_team INTO v_max_team_size 
    FROM competition_settings WHERE competition_id = v_dest_comp_id;
    IF v_max_team_size IS NULL OR v_max_team_size <= 0 THEN
        v_max_team_size := 5;
    END IF;

    -- 10. Check destination capacity atomically under row lock
    SELECT COUNT(*) INTO v_dest_count 
    FROM team_members WHERE team_id = p_dest_team_id;
    IF v_dest_count >= v_max_team_size THEN
        RAISE EXCEPTION 'Destination team is full (maximum % members)', v_max_team_size
            USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    -- 11. Move member atomically
    UPDATE team_members 
    SET team_id = p_dest_team_id, updated_at = NOW()
    WHERE id = p_member_id AND team_id = p_source_team_id;

    -- 12. Write audit log in same transaction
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


-- 2. Atomic member addition (Leader or Admin action)
CREATE OR REPLACE FUNCTION fn_add_team_member(
    p_team_id UUID,
    p_full_name TEXT,
    p_email TEXT DEFAULT NULL,
    p_role_title TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_actor_id UUID;
    v_comp_id UUID;
    v_leader_id UUID;
    v_is_admin BOOLEAN;
    v_max_members INT;
    v_current_count INT;
    v_new_id UUID;
BEGIN
    v_actor_id := auth.uid();
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    -- Lock team row
    SELECT competition_id, leader_id INTO v_comp_id, v_leader_id 
    FROM teams WHERE id = p_team_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Team not found' USING ERRCODE = 'P0002';
    END IF;

    -- Check caller permissions
    v_is_admin := EXISTS (
        SELECT 1 FROM competition_roles 
        WHERE user_id = v_actor_id AND competition_id = v_comp_id AND role = 'admin'
    );

    IF NOT v_is_admin AND v_leader_id <> v_actor_id THEN
        RAISE EXCEPTION 'Unauthorized: must be team leader or competition admin' USING ERRCODE = '42501';
    END IF;

    -- Load max members limit
    SELECT max_members_per_team INTO v_max_members 
    FROM competition_settings WHERE competition_id = v_comp_id;
    IF v_max_members IS NULL OR v_max_members <= 0 THEN
        v_max_members := 5;
    END IF;

    -- Check capacity under lock
    SELECT COUNT(*) INTO v_current_count FROM team_members WHERE team_id = p_team_id;
    IF v_current_count >= v_max_members THEN
        RAISE EXCEPTION 'Team is full (maximum % members)', v_max_members USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    -- Insert new member
    INSERT INTO team_members (team_id, full_name, email, role_title, created_at, updated_at)
    VALUES (p_team_id, TRIM(p_full_name), NULLIF(TRIM(p_email), ''), NULLIF(TRIM(p_role_title), ''), NOW(), NOW())
    RETURNING id INTO v_new_id;

    -- Audit log
    INSERT INTO audit_logs (
        competition_id, actor_id, action, entity, entity_id, old_value, new_value
    ) VALUES (
        v_comp_id, v_actor_id, 'ADD_MEMBER', 'team_members', v_new_id::text,
        NULL, jsonb_build_object('team_id', p_team_id, 'full_name', p_full_name)
    );

    RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION fn_add_team_member(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION fn_add_team_member(UUID, TEXT, TEXT, TEXT) TO authenticated;


-- 3. Atomic member removal (Leader or Admin action)
CREATE OR REPLACE FUNCTION fn_remove_team_member(
    p_team_id UUID,
    p_member_id UUID
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_actor_id UUID;
    v_comp_id UUID;
    v_leader_id UUID;
    v_is_admin BOOLEAN;
BEGIN
    v_actor_id := auth.uid();
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    SELECT competition_id, leader_id INTO v_comp_id, v_leader_id 
    FROM teams WHERE id = p_team_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Team not found' USING ERRCODE = 'P0002';
    END IF;

    v_is_admin := EXISTS (
        SELECT 1 FROM competition_roles 
        WHERE user_id = v_actor_id AND competition_id = v_comp_id AND role = 'admin'
    );

    IF NOT v_is_admin AND v_leader_id <> v_actor_id THEN
        RAISE EXCEPTION 'Unauthorized: must be team leader or admin' USING ERRCODE = '42501';
    END IF;

    DELETE FROM team_members 
    WHERE id = p_member_id AND team_id = p_team_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member not found in team' USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO audit_logs (
        competition_id, actor_id, action, entity, entity_id, old_value, new_value
    ) VALUES (
        v_comp_id, v_actor_id, 'REMOVE_MEMBER', 'team_members', p_member_id::text,
        jsonb_build_object('team_id', p_team_id), NULL
    );
END;
$$;

REVOKE ALL ON FUNCTION fn_remove_team_member(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION fn_remove_team_member(UUID, UUID) TO authenticated;


-- 4. Server-Only Provisioning RPC: fn_register_team_leader
-- RESTRICTED STRICTLY TO service_role!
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
    -- 1. Validate that p_user_id exists in auth.users
    SELECT email INTO v_user_email FROM auth.users WHERE id = p_user_id;
    IF v_user_email IS NULL THEN
        RAISE EXCEPTION 'Target user not found in auth.users' USING ERRCODE = 'P0002';
    END IF;

    -- 2. Lock competition_settings row for update
    SELECT registration_status, registration_deadline, max_teams 
    INTO v_reg_status, v_reg_deadline, v_max_teams
    FROM competition_settings 
    WHERE competition_id = p_competition_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Competition settings not found' USING ERRCODE = 'P0002';
    END IF;

    -- 3. Validate competition state
    IF v_reg_status <> 'open' THEN
        RAISE EXCEPTION 'Registration is currently %', v_reg_status USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    -- 4. Validate registration deadline
    IF v_reg_deadline IS NOT NULL AND NOW() > v_reg_deadline THEN
        RAISE EXCEPTION 'Registration deadline has passed' USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    -- 5. Lock teams in this competition to validate capacity and team-name uniqueness
    SELECT COUNT(*) INTO v_current_teams 
    FROM teams WHERE competition_id = p_competition_id;
    
    IF v_current_teams >= v_max_teams THEN
        RAISE EXCEPTION 'Competition team capacity reached (maximum % teams)', v_max_teams
            USING ERRCODE = 'CHECK_VIOLATION';
    END IF;

    -- 6. Validate team-name uniqueness (case-insensitive)
    IF EXISTS (
        SELECT 1 FROM teams 
        WHERE competition_id = p_competition_id 
          AND LOWER(TRIM(name)) = LOWER(TRIM(p_team_name))
    ) THEN
        RAISE EXCEPTION 'Team name "%" is already taken', p_team_name USING ERRCODE = '23505';
    END IF;

    -- 7. Validate that user is not already leading a team in this competition
    IF EXISTS (
        SELECT 1 FROM teams 
        WHERE competition_id = p_competition_id AND leader_id = p_user_id
    ) THEN
        RAISE EXCEPTION 'User is already a leader in this competition' USING ERRCODE = '23505';
    END IF;

    -- 8. Upsert profiles row
    INSERT INTO profiles (id, full_name, email, created_at)
    VALUES (p_user_id, TRIM(p_full_name), v_user_email, NOW())
    ON CONFLICT (id) DO UPDATE SET 
        full_name = EXCLUDED.full_name,
        email = EXCLUDED.email;

    -- 9. Create scoped leader role
    INSERT INTO competition_roles (user_id, competition_id, role, created_at)
    VALUES (p_user_id, p_competition_id, 'leader', NOW())
    ON CONFLICT (competition_id, user_id, role) DO NOTHING;

    -- 10. Create team with pending status
    INSERT INTO teams (competition_id, name, leader_id, status, created_at)
    VALUES (p_competition_id, TRIM(p_team_name), p_user_id, 'pending', NOW())
    RETURNING id INTO v_new_team_id;

    -- 11. Insert leader into team_members table as first member
    INSERT INTO team_members (team_id, full_name, email, role_title, created_at)
    VALUES (v_new_team_id, TRIM(p_full_name), v_user_email, 'Team Leader', NOW());

    -- 12. Write immutable audit log
    INSERT INTO audit_logs (
        competition_id, actor_id, action, entity, entity_id, old_value, new_value
    ) VALUES (
        p_competition_id, p_user_id, 'REGISTER_TEAM_LEADER', 'teams', v_new_team_id::text,
        NULL, jsonb_build_object('team_name', p_team_name, 'leader_id', p_user_id)
    );

    RETURN v_new_team_id;
END;
$$;

-- RESTRICT EXECUTION STRICTLY TO service_role!
REVOKE ALL ON FUNCTION fn_register_team_leader(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION fn_register_team_leader(UUID, UUID, TEXT, TEXT) TO service_role;
