-- Migration: 20261009000001_admins_read_competition_profiles.sql
-- Description: Allow competition administrators to read user profiles for team leaders and members

CREATE POLICY "Admins read competition profiles"
    ON profiles FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM competition_roles
            WHERE user_id = auth.uid()
              AND role = 'admin'
        )
    );
