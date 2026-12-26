-- Migration: 20261120000001_judge_review_system.sql
-- Description: Adds flexible Reviewer / Judge System, evaluation assignments, claiming & locking mechanisms, and RLS policies

-- 1. Add review configuration columns to competition_settings
ALTER TABLE competition_settings 
ADD COLUMN IF NOT EXISTS review_mode TEXT NOT NULL DEFAULT 'quota_consensus' 
    CHECK (review_mode IN ('quota_consensus', 'exclusive_claim', 'open_review')),
ADD COLUMN IF NOT EXISTS required_reviews_per_team INTEGER NOT NULL DEFAULT 2 
    CHECK (required_reviews_per_team >= 1),
ADD COLUMN IF NOT EXISTS claim_lock_minutes INTEGER NOT NULL DEFAULT 60 
    CHECK (claim_lock_minutes >= 5),
ADD COLUMN IF NOT EXISTS blind_reviewing BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS allow_judge_claiming BOOLEAN NOT NULL DEFAULT true;

-- 2. Create evaluation_assignments table for tracking project reviews & locks
CREATE TABLE IF NOT EXISTS evaluation_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    judge_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('claimed', 'completed', 'released')),
    claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    feedback TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_team_judge_assignment UNIQUE (team_id, judge_id)
);

CREATE INDEX IF NOT EXISTS idx_eval_assignments_comp ON evaluation_assignments(competition_id);
CREATE INDEX IF NOT EXISTS idx_eval_assignments_team ON evaluation_assignments(team_id);
CREATE INDEX IF NOT EXISTS idx_eval_assignments_judge ON evaluation_assignments(judge_id);
CREATE INDEX IF NOT EXISTS idx_eval_assignments_status ON evaluation_assignments(status);

-- 3. Enable RLS on evaluation_assignments
ALTER TABLE evaluation_assignments ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'evaluation_assignments' 
          AND policyname = 'Admins full access on evaluation_assignments'
    ) THEN
        CREATE POLICY "Admins full access on evaluation_assignments"
            ON evaluation_assignments FOR ALL
            TO authenticated
            USING (
                EXISTS (
                    SELECT 1 FROM competition_roles
                    WHERE user_id = auth.uid()
                      AND competition_id = evaluation_assignments.competition_id
                      AND role = 'admin'
                )
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'evaluation_assignments' 
          AND policyname = 'Judges read evaluation_assignments'
    ) THEN
        CREATE POLICY "Judges read evaluation_assignments"
            ON evaluation_assignments FOR SELECT
            TO authenticated
            USING (
                EXISTS (
                    SELECT 1 FROM competition_roles
                    WHERE user_id = auth.uid()
                      AND competition_id = evaluation_assignments.competition_id
                      AND role IN ('admin', 'judge')
                )
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'evaluation_assignments' 
          AND policyname = 'Judges insert own evaluation_assignments'
    ) THEN
        CREATE POLICY "Judges insert own evaluation_assignments"
            ON evaluation_assignments FOR INSERT
            TO authenticated
            WITH CHECK (
                judge_id = auth.uid()
                AND EXISTS (
                    SELECT 1 FROM competition_roles
                    WHERE user_id = auth.uid()
                      AND competition_id = evaluation_assignments.competition_id
                      AND role IN ('admin', 'judge')
                )
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'evaluation_assignments' 
          AND policyname = 'Judges update own evaluation_assignments'
    ) THEN
        CREATE POLICY "Judges update own evaluation_assignments"
            ON evaluation_assignments FOR UPDATE
            TO authenticated
            USING (
                judge_id = auth.uid()
                AND EXISTS (
                    SELECT 1 FROM competition_roles
                    WHERE user_id = auth.uid()
                      AND competition_id = evaluation_assignments.competition_id
                      AND role IN ('admin', 'judge')
                )
            );
    END IF;
END $$;

-- 4. Grant Judges read permissions on submissions, confirmed teams, and storage
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'submissions' 
          AND policyname = 'Judges read submissions'
    ) THEN
        CREATE POLICY "Judges read submissions"
            ON submissions FOR SELECT
            TO authenticated
            USING (
                EXISTS (
                    SELECT 1 FROM competition_roles cr
                    WHERE cr.user_id = auth.uid()
                      AND cr.competition_id = submissions.competition_id
                      AND cr.role IN ('admin', 'judge')
                )
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'teams' 
          AND policyname = 'Judges read confirmed teams'
    ) THEN
        CREATE POLICY "Judges read confirmed teams"
            ON teams FOR SELECT
            TO authenticated
            USING (
                status = 'confirmed'
                AND EXISTS (
                    SELECT 1 FROM competition_roles cr
                    WHERE cr.user_id = auth.uid()
                      AND cr.competition_id = teams.competition_id
                      AND cr.role IN ('admin', 'judge')
                )
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
          AND schemaname = 'storage'
          AND policyname = 'Judges read all project deliverables'
    ) THEN
        CREATE POLICY "Judges read all project deliverables"
            ON storage.objects FOR SELECT
            TO authenticated
            USING (
                bucket_id = 'submissions'
                AND EXISTS (
                    SELECT 1 FROM competition_roles cr
                    JOIN teams t ON t.competition_id = cr.competition_id
                    WHERE t.id::text = (storage.foldername(name))[1]
                      AND cr.user_id = auth.uid()
                      AND cr.role IN ('admin', 'judge')
                )
            );
    END IF;
END $$;

-- 5. Stored Procedures for atomic Claiming & Locking
CREATE OR REPLACE FUNCTION fn_claim_submission(p_team_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_judge_id UUID;
    v_comp_id UUID;
    v_review_mode TEXT;
    v_required_reviews INT;
    v_lock_minutes INT;
    v_allow_claiming BOOLEAN;
    v_completed_count INT;
    v_active_claims INT;
    v_existing_status TEXT;
    v_expires_at TIMESTAMPTZ;
BEGIN
    v_judge_id := auth.uid();
    IF v_judge_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.';
    END IF;

    -- Look up team competition
    SELECT competition_id INTO v_comp_id FROM teams WHERE id = p_team_id;
    IF v_comp_id IS NULL THEN
        RAISE EXCEPTION 'Target team not found.';
    END IF;

    -- Verify caller has judge or admin role
    IF NOT EXISTS (
        SELECT 1 FROM competition_roles 
        WHERE user_id = v_judge_id AND competition_id = v_comp_id AND role IN ('judge', 'admin')
    ) THEN
        RAISE EXCEPTION 'Unauthorized: Evaluator role required.';
    END IF;

    -- Fetch competition settings
    SELECT 
        COALESCE(review_mode, 'quota_consensus'),
        COALESCE(required_reviews_per_team, 2),
        COALESCE(claim_lock_minutes, 60),
        COALESCE(allow_judge_claiming, true)
    INTO v_review_mode, v_required_reviews, v_lock_minutes, v_allow_claiming
    FROM competition_settings
    WHERE competition_id = v_comp_id;

    IF NOT v_allow_claiming THEN
        RAISE EXCEPTION 'Self-assignment of project reviews is currently disabled by administrator.';
    END IF;

    -- Check if this judge already has an assignment for this team
    SELECT status INTO v_existing_status 
    FROM evaluation_assignments 
    WHERE team_id = p_team_id AND judge_id = v_judge_id;

    IF v_existing_status = 'completed' THEN
        RAISE EXCEPTION 'You have already completed evaluation for this team.';
    END IF;

    -- Check project capacity based on review mode
    IF v_review_mode = 'exclusive_claim' THEN
        -- Check if any other judge has an active claim or completion
        IF EXISTS (
            SELECT 1 FROM evaluation_assignments
            WHERE team_id = p_team_id
              AND judge_id != v_judge_id
              AND (
                  status = 'completed' 
                  OR (status = 'claimed' AND (expires_at IS NULL OR expires_at > NOW()))
              )
        ) THEN
            RAISE EXCEPTION 'This project is already claimed or reviewed by another judge.';
        END IF;
    ELSIF v_review_mode = 'quota_consensus' THEN
        SELECT COUNT(*) INTO v_completed_count 
        FROM evaluation_assignments 
        WHERE team_id = p_team_id AND status = 'completed';

        SELECT COUNT(*) INTO v_active_claims 
        FROM evaluation_assignments 
        WHERE team_id = p_team_id 
          AND judge_id != v_judge_id
          AND status = 'claimed' 
          AND (expires_at IS NULL OR expires_at > NOW());

        IF (v_completed_count + v_active_claims) >= v_required_reviews THEN
            RAISE EXCEPTION 'Review capacity reached for this team (Maximum % evaluations).', v_required_reviews;
        END IF;
    END IF;

    v_expires_at := NOW() + (v_lock_minutes || ' minutes')::INTERVAL;

    -- Upsert assignment record
    INSERT INTO evaluation_assignments (
        competition_id,
        team_id,
        judge_id,
        status,
        claimed_at,
        expires_at,
        updated_at
    ) VALUES (
        v_comp_id,
        p_team_id,
        v_judge_id,
        'claimed',
        NOW(),
        v_expires_at,
        NOW()
    )
    ON CONFLICT (team_id, judge_id) 
    DO UPDATE SET 
        status = 'claimed',
        claimed_at = NOW(),
        expires_at = v_expires_at,
        updated_at = NOW();

    RETURN jsonb_build_object(
        'success', true,
        'team_id', p_team_id,
        'expires_at', v_expires_at,
        'message', 'Project successfully claimed for evaluation.'
    );
END;
$$;

-- Function to release a claimed submission
CREATE OR REPLACE FUNCTION fn_release_submission(p_team_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_judge_id UUID;
BEGIN
    v_judge_id := auth.uid();
    IF v_judge_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.';
    END IF;

    UPDATE evaluation_assignments
    SET status = 'released',
        updated_at = NOW()
    WHERE team_id = p_team_id 
      AND judge_id = v_judge_id 
      AND status = 'claimed';

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Project claim successfully released.'
    );
END;
$$;
