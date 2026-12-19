-- CaffCrew: restaurant currency + Super Admin editable plans + team members.
-- Run ONCE in Supabase > SQL Editor (safe to run again). Run it BEFORE uploading the new website files.
-- Needs the existing public.is_platform_admin() function and the "menu-images" storage bucket.

BEGIN;

-- 1) Currency chosen by each restaurant (Admin > Menu > Currency). Default stays Indian Rupee.
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'restaurants_currency_check' AND conrelid = 'public.restaurants'::regclass) THEN
    ALTER TABLE public.restaurants ADD CONSTRAINT restaurants_currency_check CHECK (currency ~ '^[A-Z]{3}$');
  END IF;
END $$;

-- guests (not logged in) must be able to read it on the QR order page
GRANT SELECT (currency) ON public.restaurants TO anon, authenticated;

-- 2) Plans: everyone can read (website pricing), only Super Admin can add / edit / delete
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.plans TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.plans TO authenticated;

DROP POLICY IF EXISTS plans_public_read ON public.plans;
CREATE POLICY plans_public_read ON public.plans FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS plans_superadmin_write ON public.plans;
CREATE POLICY plans_superadmin_write ON public.plans FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- 3) Team members shown in "Our Team" on the website
CREATE TABLE IF NOT EXISTS public.team_members (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  role        text,
  photo_url   text,
  sort_order  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.team_members TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.team_members TO authenticated;

DROP POLICY IF EXISTS team_public_read ON public.team_members;
CREATE POLICY team_public_read ON public.team_members FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS team_superadmin_write ON public.team_members;
CREATE POLICY team_superadmin_write ON public.team_members FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- start with the two people already on the website (only if the table is empty)
INSERT INTO public.team_members (name, role, photo_url, sort_order)
SELECT v.name, v.role, v.photo_url, v.sort_order
FROM (VALUES
  ('Shivam Sonkar', 'Owner',     'assets/coffee/team-shivam.webp', 0),
  ('Vivek Verma',   'Developer', 'assets/coffee/team-vivek.webp',  1)
) AS v(name, role, photo_url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.team_members);

-- 4) Super Admin may upload team photos into the existing menu-images bucket (folder "team/")
DROP POLICY IF EXISTS team_photos_superadmin_upload ON storage.objects;
CREATE POLICY team_photos_superadmin_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'menu-images' AND (storage.foldername(name))[1] = 'team' AND public.is_platform_admin());

COMMIT;
