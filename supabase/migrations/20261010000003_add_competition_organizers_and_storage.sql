-- Migration: 20261010000003_add_competition_organizers_and_storage.sql
-- Description: Create competition_organizers table, public storage bucket for organizer photos, and RLS policies

-- 1. Create competition_organizers table
CREATE TABLE IF NOT EXISTS competition_organizers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    role_title TEXT NOT NULL,
    email TEXT,
    photo_url TEXT,
    bio_markdown TEXT,
    display_order INT NOT NULL DEFAULT 0,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for public queries
CREATE INDEX IF NOT EXISTS idx_organizers_comp_pub_order 
    ON competition_organizers(competition_id, published, display_order ASC);

-- 2. Enable RLS
ALTER TABLE competition_organizers ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies
CREATE POLICY "Public read published organizers"
    ON competition_organizers FOR SELECT
    USING (published = true);

CREATE POLICY "Admin manage organizers"
    ON competition_organizers FOR ALL
    TO authenticated
    USING (is_competition_admin(competition_id))
    WITH CHECK (is_competition_admin(competition_id));

-- 4. Create public storage bucket 'organizers' for committee member avatars/photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'organizers',
    'organizers',
    true,
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- 5. Storage RLS Policies for 'organizers'
CREATE POLICY "Public read organizer photos"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'organizers');

CREATE POLICY "Admins upload organizer photos"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'organizers'
        AND EXISTS (
            SELECT 1 FROM competition_roles
            WHERE user_id = auth.uid()
              AND role = 'admin'
        )
    );

CREATE POLICY "Admins update organizer photos"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'organizers'
        AND EXISTS (
            SELECT 1 FROM competition_roles
            WHERE user_id = auth.uid()
              AND role = 'admin'
        )
    );

CREATE POLICY "Admins delete organizer photos"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'organizers'
        AND EXISTS (
            SELECT 1 FROM competition_roles
            WHERE user_id = auth.uid()
              AND role = 'admin'
        )
    );
