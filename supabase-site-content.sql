-- Editable landing page (Super Admin only). Run once in the Supabase SQL Editor.
BEGIN;
CREATE TABLE IF NOT EXISTS public.site_content (
  id int PRIMARY KEY CHECK (id = 1),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_content FROM anon, authenticated;
GRANT SELECT ON public.site_content TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_content TO authenticated;
DROP POLICY IF EXISTS site_read ON public.site_content;
CREATE POLICY site_read ON public.site_content FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS site_superadmin ON public.site_content;
CREATE POLICY site_superadmin ON public.site_content FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());
DROP POLICY IF EXISTS site_images_superadmin ON storage.objects;
CREATE POLICY site_images_superadmin ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'menu-images' AND (storage.foldername(name))[1] = 'site' AND public.is_platform_admin());
COMMIT;
