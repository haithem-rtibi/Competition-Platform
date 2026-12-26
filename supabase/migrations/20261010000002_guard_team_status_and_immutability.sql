-- Migration: 20261010000002_guard_team_status_and_immutability.sql
-- Description: Prevent proxy request tampering on teams table (self-confirmation, leader hijacking, competition switching).

CREATE OR REPLACE FUNCTION fn_trigger_guard_team_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- Only admin can change team status (e.g. from pending to confirmed or rejected)
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        IF NOT is_competition_admin(OLD.competition_id) THEN
            RAISE EXCEPTION 'Unauthorized: only competition administrators can change team registration status'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    -- Only admin can reassign a team's leader
    IF OLD.leader_id IS DISTINCT FROM NEW.leader_id THEN
        IF NOT is_competition_admin(OLD.competition_id) THEN
            RAISE EXCEPTION 'Unauthorized: only competition administrators can reassign team leaders'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    -- Competition ID of a team is strictly immutable
    IF OLD.competition_id IS DISTINCT FROM NEW.competition_id THEN
        RAISE EXCEPTION 'Cannot transfer a team to another competition'
            USING ERRCODE = '22023';
    END IF;

    RETURN NEW;
END;
$$;

DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'tr_guard_team_immutability') THEN 
        CREATE TRIGGER tr_guard_team_immutability 
        BEFORE UPDATE ON teams 
        FOR EACH ROW 
        EXECUTE FUNCTION fn_trigger_guard_team_immutability(); 
    END IF; 
END $$;
