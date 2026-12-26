-- Seed: seed.sql
-- Description: Default initial configuration for a fresh competition platform deployment

DO $$
DECLARE
    v_org_id UUID := '11111111-1111-1111-1111-111111111111';
    v_comp_id UUID := '22222222-2222-2222-2222-222222222222';
BEGIN
    -- 1. Insert default organization
    INSERT INTO organizations (id, name, slug)
    VALUES (v_org_id, 'Open Tech University', 'open-tech-uni')
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name;

    -- 2. Insert default competition
    INSERT INTO competitions (id, org_id, name, slug, description, status)
    VALUES (
        v_comp_id,
        v_org_id,
        'National AI & Engineering Hackathon 2026',
        'hackathon-2026',
        'Annual premier student engineering hackathon bringing together top engineering minds to build AI solutions.',
        'active'
    )
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name;

    -- 3. Insert default competition settings
    INSERT INTO competition_settings (
        competition_id,
        max_teams,
        max_members_per_team,
        registration_status,
        registration_deadline,
        registration_timezone,
        submission_deadline,
        submission_timezone,
        leaderboard_enabled,
        winner_count,
        show_scores,
        show_ranking,
        show_team_members,
        public_teams_enabled,
        rules_enabled,
        announcements_enabled,
        maintenance_mode,
        brand_colors,
        logos,
        captcha_enabled,
        captcha_site_key
    ) VALUES (
        v_comp_id,
        20,
        5,
        'open',
        NOW() + INTERVAL '14 days',
        'UTC',
        NOW() + INTERVAL '21 days',
        'UTC',
        TRUE,
        3,
        TRUE,
        TRUE,
        TRUE,
        TRUE,
        TRUE,
        TRUE,
        FALSE,
        '{"primary": "hsl(221.2 83.2% 53.3%)", "secondary": "hsl(210 40% 96.1%)", "accent": "hsl(210 40% 96.1%)"}'::jsonb,
        '{"light": "/logo.svg", "dark": "/logo.svg"}'::jsonb,
        FALSE,
        NULL
    )
    ON CONFLICT (competition_id) DO NOTHING;

    -- 4. Insert default scoring criteria
    INSERT INTO score_criteria (competition_id, name, description, weight, max_score, display_order)
    VALUES
        (v_comp_id, 'Technical Execution & Architecture', 'Quality of code, robustness, architecture, and technology choice.', 2.0, 100, 1),
        (v_comp_id, 'Innovation & Originality', 'Uniqueness of the solution and creative use of AI capabilities.', 1.5, 100, 2),
        (v_comp_id, 'Design & User Experience', 'Clarity, responsiveness, ease of use, and visual appeal.', 1.0, 100, 3),
        (v_comp_id, 'Documentation & Presentation', 'Clarity of documentation and quality of the final pitch/demo.', 1.0, 100, 4)
    ON CONFLICT (competition_id, name) DO NOTHING;

    -- 5. Insert default competition rules
    INSERT INTO rules (competition_id, title, content, display_order, published)
    VALUES
        (v_comp_id, 'Eligibility & Team Composition', 'Teams may consist of a maximum of 5 members. Only registered students of accredited universities are eligible.', 1, TRUE),
        (v_comp_id, 'Code Originality & Ethics', 'All code submitted must be developed during the competition period. Utilizing open-source libraries is permitted with attribution.', 2, TRUE),
        (v_comp_id, 'Deliverable Requirements', 'Teams must submit a valid GitHub repository URL and a Markdown documentation file (.md) detailing their architecture before the deadline.', 3, TRUE),
        (v_comp_id, 'Evaluation & Fair Play', 'Projects will be scored by the judging panel across established technical criteria. Decisions of the jury are final.', 4, TRUE)
    ON CONFLICT DO NOTHING;

    -- 6. Insert default welcome announcement
    INSERT INTO announcements (competition_id, title, content, priority, published, publish_date)
    VALUES (
        v_comp_id,
        'Welcome to National AI & Engineering Hackathon 2026',
        'Registration is officially open! Team leaders can register their team, assemble up to 5 members, and prepare their project deliverables.',
        'normal',
        TRUE,
        NOW()
    )
    ON CONFLICT DO NOTHING;

    -- 7. Insert default landing page CMS content
    INSERT INTO cms_pages (competition_id, page_key, content)
    VALUES (
        v_comp_id,
        'landing',
        '{
            "heroTitle": "Build the Future with Intelligence",
            "heroDescription": "The premier university engineering competition. 20 teams. 100 builders. Build groundbreaking solutions in 48 hours.",
            "ctaText": "Register Your Team",
            "ctaUrl": "/register"
        }'::jsonb
    )
    ON CONFLICT (competition_id, page_key) DO UPDATE SET content = EXCLUDED.content;

    -- 8. Insert default feature flags
    INSERT INTO feature_flags (competition_id, key, enabled)
    VALUES
        (v_comp_id, 'registration', TRUE),
        (v_comp_id, 'teamEditing', TRUE),
        (v_comp_id, 'leaderboard', TRUE),
        (v_comp_id, 'rules', TRUE),
        (v_comp_id, 'announcements', TRUE),
        (v_comp_id, 'githubSubmission', TRUE),
        (v_comp_id, 'documentSubmission', TRUE),
        (v_comp_id, 'captcha', FALSE),
        (v_comp_id, 'publicTeams', TRUE)
    ON CONFLICT (competition_id, key) DO UPDATE SET enabled = EXCLUDED.enabled;

END $$;
