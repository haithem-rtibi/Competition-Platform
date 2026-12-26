-- Migration: 20261010000004_branding_storage_bucket.sql
-- Description: Create public storage bucket 'branding' for competition logos and favicons with RLS policies

-- 1. Create public storage bucket 'branding'
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'branding',
    'branding',
    true,
    5242880, -- 5MB limit
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon'];

-- 2. Storage RLS Policies for 'branding'
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
          AND schemaname = 'storage'
          AND policyname = 'Public read branding logos'
    ) THEN
        CREATE POLICY "Public read branding logos"
            ON storage.objects FOR SELECT
            USING (bucket_id = 'branding');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
          AND schemaname = 'storage'
          AND policyname = 'Admins upload branding logos'
    ) THEN
        CREATE POLICY "Admins upload branding logos"
            ON storage.objects FOR INSERT
            TO authenticated
            WITH CHECK (
                bucket_id = 'branding'
                AND EXISTS (
                    SELECT 1 FROM competition_roles
                    WHERE user_id = auth.uid()
                      AND role = 'admin'
                )
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
          AND schemaname = 'storage'
          AND policyname = 'Admins update branding logos'
    ) THEN
        CREATE POLICY "Admins update branding logos"
            ON storage.objects FOR UPDATE
            TO authenticated
            USING (
                bucket_id = 'branding'
                AND EXISTS (
                    SELECT 1 FROM competition_roles
                    WHERE user_id = auth.uid()
                      AND role = 'admin'
                )
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
          AND schemaname = 'storage'
          AND policyname = 'Admins delete branding logos'
    ) THEN
        CREATE POLICY "Admins delete branding logos"
            ON storage.objects FOR DELETE
            TO authenticated
            USING (
                bucket_id = 'branding'
                AND EXISTS (
                    SELECT 1 FROM competition_roles
                    WHERE user_id = auth.uid()
                      AND role = 'admin'
                )
            );
    END IF;
END $$;
