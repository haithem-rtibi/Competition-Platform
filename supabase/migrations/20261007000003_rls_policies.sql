-- Migration: 20261007000003_rls_policies.sql
-- Description: Strict Row Level Security (RLS) policies across all tables with default-deny

-- 1. Enable RLS on every single table
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE competition_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE competition_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE score_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- 2. Security Helper Functions
CREATE OR REPLACE FUNCTION is_competition_admin(p_comp_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1 FROM competition_roles
        WHERE user_id = auth.uid()
          AND competition_id = p_comp_id
          AND role = 'admin'
    );
$$;

CREATE OR REPLACE FUNCTION is_team_leader_of(p_team_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1 FROM teams
        WHERE id = p_team_id
          AND leader_id = auth.uid()
    );
$$;

-- 3. Organizations Policies
CREATE POLICY "Public read organizations"
    ON organizations FOR SELECT
    USING (true);

-- 4. Competitions Policies
CREATE POLICY "Public read active competitions"
    ON competitions FOR SELECT
    USING (status IN ('active', 'draft'));

CREATE POLICY "Admin CRUD competitions"
    ON competitions FOR ALL
    TO authenticated
    USING (is_competition_admin(id))
    WITH CHECK (is_competition_admin(id));

-- 5. Competition Settings Policies
CREATE POLICY "Public read competition settings"
    ON competition_settings FOR SELECT
    USING (true);

CREATE POLICY "Admin update competition settings"
    ON competition_settings FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 6. Profiles Policies
CREATE POLICY "Users read own profile"
    ON profiles FOR SELECT
    TO authenticated
    USING (id = auth.uid());

CREATE POLICY "Users update own profile"
    ON profiles FOR UPDATE
    TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- 7. Competition Roles Policies
CREATE POLICY "Users read own competition roles"
    ON competition_roles FOR SELECT
    TO authenticated
    USING (user_id = auth.uid() OR is_competition_admin(competition_id));

CREATE POLICY "Admin manage competition roles"
    ON competition_roles FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 8. Teams Policies
CREATE POLICY "Public read confirmed teams"
    ON teams FOR SELECT
    USING (
        status = 'confirmed' 
        AND EXISTS (
            SELECT 1 FROM competition_settings 
            WHERE competition_id = teams.competition_id 
              AND public_teams_enabled = true
        )
    );

CREATE POLICY "Leaders read own team"
    ON teams FOR SELECT
    TO authenticated
    USING (leader_id = auth.uid() OR is_competition_admin(competition_id));

CREATE POLICY "Leaders update own team bio/details"
    ON teams FOR UPDATE
    TO authenticated
    USING (leader_id = auth.uid() OR is_competition_admin(competition_id))
    WITH CHECK (leader_id = auth.uid() OR is_competition_admin(competition_id));

CREATE POLICY "Admin CRUD teams"
    ON teams FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 9. Team Members Policies
CREATE POLICY "Public read team members of confirmed teams"
    ON team_members FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM teams t
            JOIN competition_settings cs ON cs.competition_id = t.competition_id
            WHERE t.id = team_members.team_id 
              AND t.status = 'confirmed'
              AND cs.public_teams_enabled = true
        )
    );

CREATE POLICY "Leaders read own team members"
    ON team_members FOR SELECT
    TO authenticated
    USING (
        is_team_leader_of(team_id)
        OR EXISTS (
            SELECT 1 FROM teams t 
            WHERE t.id = team_members.team_id 
              AND is_competition_admin(t.competition_id)
        )
    );

CREATE POLICY "Leaders modify own team members"
    ON team_members FOR ALL
    TO authenticated
    USING (
        is_team_leader_of(team_id)
        OR EXISTS (
            SELECT 1 FROM teams t 
            WHERE t.id = team_members.team_id 
              AND is_competition_admin(t.competition_id)
        )
    )
    WITH CHECK (
        is_team_leader_of(team_id)
        OR EXISTS (
            SELECT 1 FROM teams t 
            WHERE t.id = team_members.team_id 
              AND is_competition_admin(t.competition_id)
        )
    );

-- 10. Registration Attempts Policies (Service Role only: NO client access)
-- Default deny is active, no policies granted to anon or authenticated.

-- 11. Submission Fields Policies
CREATE POLICY "Public read submission fields"
    ON submission_fields FOR SELECT
    USING (true);

CREATE POLICY "Admin manage submission fields"
    ON submission_fields FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 12. Submissions Policies
CREATE POLICY "Leaders read own submission"
    ON submissions FOR SELECT
    TO authenticated
    USING (
        is_team_leader_of(team_id) 
        OR is_competition_admin(competition_id)
    );

CREATE POLICY "Leaders upsert own submission before deadline"
    ON submissions FOR ALL
    TO authenticated
    USING (
        is_team_leader_of(team_id)
        AND EXISTS (
            SELECT 1 FROM competition_settings cs
            WHERE cs.competition_id = submissions.competition_id
              AND (cs.submission_deadline IS NULL OR NOW() <= cs.submission_deadline)
        )
    )
    WITH CHECK (
        is_team_leader_of(team_id)
        AND EXISTS (
            SELECT 1 FROM competition_settings cs
            WHERE cs.competition_id = submissions.competition_id
              AND (cs.submission_deadline IS NULL OR NOW() <= cs.submission_deadline)
        )
    );

CREATE POLICY "Admin CRUD submissions"
    ON submissions FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 13. Score Criteria Policies
CREATE POLICY "Public read score criteria"
    ON score_criteria FOR SELECT
    USING (true);

CREATE POLICY "Admin manage score criteria"
    ON score_criteria FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 14. Scores Policies
CREATE POLICY "Judges and Admins read scores"
    ON scores FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM teams t
            WHERE t.id = scores.team_id
              AND (
                  is_competition_admin(t.competition_id)
                  OR EXISTS (
                      SELECT 1 FROM competition_roles cr
                      WHERE cr.user_id = auth.uid()
                        AND cr.competition_id = t.competition_id
                        AND cr.role IN ('admin', 'judge')
                  )
              )
        )
    );

CREATE POLICY "Judges and Admins manage scores"
    ON scores FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM teams t
            WHERE t.id = scores.team_id
              AND (
                  is_competition_admin(t.competition_id)
                  OR EXISTS (
                      SELECT 1 FROM competition_roles cr
                      WHERE cr.user_id = auth.uid()
                        AND cr.competition_id = t.competition_id
                        AND cr.role IN ('admin', 'judge')
                  )
              )
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM teams t
            WHERE t.id = scores.team_id
              AND (
                  is_competition_admin(t.competition_id)
                  OR EXISTS (
                      SELECT 1 FROM competition_roles cr
                      WHERE cr.user_id = auth.uid()
                        AND cr.competition_id = t.competition_id
                        AND cr.role IN ('admin', 'judge')
                  )
              )
        )
    );

-- 15. Rules Policies
CREATE POLICY "Public read published rules"
    ON rules FOR SELECT
    USING (published = true);

CREATE POLICY "Admin manage rules"
    ON rules FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 16. Announcements Policies
CREATE POLICY "Public read published announcements"
    ON announcements FOR SELECT
    USING (published = true);

CREATE POLICY "Admin manage announcements"
    ON announcements FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 17. CMS Pages Policies
CREATE POLICY "Public read cms pages"
    ON cms_pages FOR SELECT
    USING (true);

CREATE POLICY "Admin manage cms pages"
    ON cms_pages FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 18. Feature Flags Policies
CREATE POLICY "Public read feature flags"
    ON feature_flags FOR SELECT
    USING (true);

CREATE POLICY "Admin manage feature flags"
    ON feature_flags FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 19. Audit Logs Policies (Admin read-only, direct client mutation denied)
CREATE POLICY "Admin read audit logs"
    ON audit_logs FOR SELECT
    TO authenticated
    USING (is_competition_admin(competition_id));
