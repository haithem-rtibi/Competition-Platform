-- Migration: 20261007000005_storage_buckets.sql
-- Description: Create private storage bucket 'submissions' and RLS policies for project documentation

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'submissions',
    'submissions',
    false,
    5242880, -- 5MB limit
    ARRAY['text/markdown', 'text/plain', 'application/octet-stream']
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = 5242880;

-- Storage RLS: Leaders can upload to submissions/<team_id>/*
CREATE POLICY "Leaders upload own project deliverables"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'submissions'
        AND EXISTS (
            SELECT 1 FROM teams
            WHERE id::text = (storage.foldername(name))[1]
              AND leader_id = auth.uid()
        )
    );

-- Storage RLS: Leaders can read own project deliverables
CREATE POLICY "Leaders read own project deliverables"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'submissions'
        AND EXISTS (
            SELECT 1 FROM teams
            WHERE id::text = (storage.foldername(name))[1]
              AND leader_id = auth.uid()
        )
    );

-- Storage RLS: Leaders can update/overwrite own project deliverables
CREATE POLICY "Leaders update own project deliverables"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'submissions'
        AND EXISTS (
            SELECT 1 FROM teams
            WHERE id::text = (storage.foldername(name))[1]
              AND leader_id = auth.uid()
        )
    );

-- Storage RLS: Admins can read all deliverables
CREATE POLICY "Admins read all project deliverables"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'submissions'
        AND EXISTS (
            SELECT 1 FROM competition_roles cr
            JOIN teams t ON t.competition_id = cr.competition_id
            WHERE t.id::text = (storage.foldername(name))[1]
              AND cr.user_id = auth.uid()
              AND cr.role = 'admin'
        )
    );
