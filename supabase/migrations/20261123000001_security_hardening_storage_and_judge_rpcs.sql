-- Migration: 20261123000001_security_hardening_storage_and_judge_rpcs.sql
-- Description: Security audit remediation.
--   1. Scope 'branding' and 'organizers' storage write policies to the admin's own competition folder
--      (previously ANY admin of ANY competition could write to every competition's folder).
--   2. Explicitly revoke PUBLIC/anon execution on judge SECURITY DEFINER RPCs.

-- ---------------------------------------------------------------------------
-- 1. Storage: competition-scoped admin write access (folder = <competition_id>/...)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
    v_bucket TEXT;
    v_label TEXT;
BEGIN
    FOREACH v_bucket IN ARRAY ARRAY['branding', 'organizers'] LOOP
        v_label := CASE v_bucket WHEN 'branding' THEN 'branding logos' ELSE 'organizer photos' END;

        EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', 'Admins upload ' || v_label);
        EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', 'Admins update ' || v_label);
        EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', 'Admins delete ' || v_label);

        EXECUTE format($p$
            CREATE POLICY %I ON storage.objects FOR INSERT TO authenticated
            WITH CHECK (
                bucket_id = %L
                AND EXISTS (
                    SELECT 1 FROM public.competition_roles cr
                    WHERE cr.user_id = auth.uid()
                      AND cr.role = 'admin'
                      AND cr.competition_id::text = (storage.foldername(name))[1]
                )
            )$p$, 'Admins upload ' || v_label, v_bucket);

        EXECUTE format($p$
            CREATE POLICY %I ON storage.objects FOR UPDATE TO authenticated
            USING (
                bucket_id = %L
                AND EXISTS (
                    SELECT 1 FROM public.competition_roles cr
                    WHERE cr.user_id = auth.uid()
                      AND cr.role = 'admin'
                      AND cr.competition_id::text = (storage.foldername(name))[1]
                )
            )
            WITH CHECK (
                bucket_id = %L
                AND EXISTS (
                    SELECT 1 FROM public.competition_roles cr
                    WHERE cr.user_id = auth.uid()
                      AND cr.role = 'admin'
                      AND cr.competition_id::text = (storage.foldername(name))[1]
                )
            )$p$, 'Admins update ' || v_label, v_bucket, v_bucket);

        EXECUTE format($p$
            CREATE POLICY %I ON storage.objects FOR DELETE TO authenticated
            USING (
                bucket_id = %L
                AND EXISTS (
                    SELECT 1 FROM public.competition_roles cr
                    WHERE cr.user_id = auth.uid()
                      AND cr.role = 'admin'
                      AND cr.competition_id::text = (storage.foldername(name))[1]
                )
            )$p$, 'Admins delete ' || v_label, v_bucket);
    END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 2. Judge RPCs: least-privilege execution grants
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION fn_claim_submission(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION fn_claim_submission(UUID) TO authenticated;

REVOKE ALL ON FUNCTION fn_release_submission(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION fn_release_submission(UUID) TO authenticated;
