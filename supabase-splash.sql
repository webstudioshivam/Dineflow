-- Order page splash settings. Run once in the Supabase SQL Editor.
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS splash_bg_url text,
  ADD COLUMN IF NOT EXISTS splash_welcome text;
GRANT SELECT (splash_bg_url, splash_welcome) ON public.restaurants TO anon, authenticated;
GRANT UPDATE (splash_bg_url, splash_welcome) ON public.restaurants TO authenticated;
