-- Migration: 20261007000001_initial_schema.sql
-- Description: Core tables, enums, constraints, and indexes for the Competition Platform

-- 1. Enums
CREATE TYPE registration_status AS ENUM ('closed', 'open', 'scheduled');
CREATE TYPE team_status AS ENUM ('pending', 'confirmed', 'rejected', 'disabled');
CREATE TYPE competition_role_type AS ENUM ('admin', 'judge', 'leader');
CREATE TYPE announcement_priority AS ENUM ('normal', 'urgent');
CREATE TYPE submission_field_type AS ENUM ('url', 'text', 'textarea', 'file');
CREATE TYPE registration_attempt_status AS ENUM (
    'initiated',
    'auth_created',
    'provisioned',
    'failed',
    'compensated',
    'compensation_failed'
);

-- 2. Organizations
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Competitions
CREATE TABLE competitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Competition Settings (1:1 with competitions)
-- NOTE: captcha_secret_key is NEVER stored in database tables; it lives exclusively in server runtime env
CREATE TABLE competition_settings (
    competition_id UUID PRIMARY KEY REFERENCES competitions(id) ON DELETE CASCADE,
    max_teams INT NOT NULL DEFAULT 20,
    max_members_per_team INT NOT NULL DEFAULT 5,
    registration_status registration_status NOT NULL DEFAULT 'closed',
    registration_deadline TIMESTAMPTZ,
    registration_timezone TEXT NOT NULL DEFAULT 'Africa/Tunis',
    submission_deadline TIMESTAMPTZ,
    submission_timezone TEXT NOT NULL DEFAULT 'Africa/Tunis',
    leaderboard_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    winner_count INT NOT NULL DEFAULT 3,
    show_scores BOOLEAN NOT NULL DEFAULT TRUE,
    show_ranking BOOLEAN NOT NULL DEFAULT TRUE,
    show_team_members BOOLEAN NOT NULL DEFAULT TRUE,
    public_teams_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    rules_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    announcements_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
    brand_colors JSONB NOT NULL DEFAULT '{}'::jsonb,
    logos JSONB NOT NULL DEFAULT '{}'::jsonb,
    captcha_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    captcha_site_key TEXT DEFAULT NULL
);

-- 5. Profiles (1:1 with auth.users)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Competition Roles (Scoped permissions per competition)
CREATE TABLE competition_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    role competition_role_type NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_comp_user_role UNIQUE (competition_id, user_id, role)
);

-- 7. Teams
CREATE TABLE teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    leader_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    status team_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_comp_team_name UNIQUE (competition_id, name),
    CONSTRAINT uq_comp_team_leader UNIQUE (competition_id, leader_id)
);

-- 8. Team Members (Pure database records! NO auth.users accounts, no passwords)
CREATE TABLE team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT,
    role_title TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Registration Attempts (Stateful tracking & compensation table)
CREATE TABLE registration_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    user_id UUID,
    team_name TEXT NOT NULL,
    status registration_attempt_status NOT NULL,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Submission Fields (Configurable submission builder)
CREATE TABLE submission_fields (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    label TEXT NOT NULL,
    field_type submission_field_type NOT NULL,
    required BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INT NOT NULL DEFAULT 0
);

-- 11. Submissions (Exactly 1 active submission per team)
CREATE TABLE submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID NOT NULL UNIQUE REFERENCES teams(id) ON DELETE CASCADE,
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    github_url TEXT NOT NULL,
    documentation_path TEXT NOT NULL,
    custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Score Criteria
CREATE TABLE score_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    weight NUMERIC NOT NULL DEFAULT 1.0,
    max_score NUMERIC NOT NULL DEFAULT 100.0,
    display_order INT NOT NULL DEFAULT 0,
    CONSTRAINT uq_comp_criteria_name UNIQUE (competition_id, name)
);

-- 13. Scores
CREATE TABLE scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    criteria_id UUID NOT NULL REFERENCES score_criteria(id) ON DELETE CASCADE,
    judge_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    score NUMERIC NOT NULL CHECK (score >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_team_criteria_judge UNIQUE (team_id, criteria_id, judge_id)
);

-- 14. Rules
CREATE TABLE rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Announcements
CREATE TABLE announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    priority announcement_priority NOT NULL DEFAULT 'normal',
    published BOOLEAN NOT NULL DEFAULT TRUE,
    publish_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. CMS Pages
CREATE TABLE cms_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    page_key TEXT NOT NULL,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_comp_page_key UNIQUE (competition_id, page_key)
);

-- 17. Feature Flags
CREATE TABLE feature_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_comp_feature_key UNIQUE (competition_id, key)
);

-- 18. Audit Logs
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    old_value JSONB,
    new_value JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_competitions_org_id ON competitions(org_id);
CREATE INDEX idx_teams_competition_id ON teams(competition_id);
CREATE INDEX idx_teams_leader_id ON teams(leader_id);
CREATE INDEX idx_team_members_team_id ON team_members(team_id);
CREATE INDEX idx_submissions_team_id ON submissions(team_id);
CREATE INDEX idx_submissions_competition_id ON submissions(competition_id);
CREATE INDEX idx_scores_team_id ON scores(team_id);
CREATE INDEX idx_scores_criteria_id ON scores(criteria_id);
CREATE INDEX idx_audit_logs_competition_id ON audit_logs(competition_id);
CREATE INDEX idx_audit_logs_actor_id ON audit_logs(actor_id);
CREATE INDEX idx_announcements_comp_pub ON announcements(competition_id, published, publish_date DESC);
CREATE INDEX idx_rules_comp_order ON rules(competition_id, published, display_order ASC);
