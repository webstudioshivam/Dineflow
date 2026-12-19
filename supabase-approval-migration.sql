-- CaffCrew: require Super Admin approval before any restaurant goes live.
-- Apply this migration in Supabase SQL Editor BEFORE deploying the updated website.
-- It intentionally touches only public.restaurants, public.plans and public.platform_admins.

BEGIN;

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES auth.users(id);

-- Keep existing live/paid restaurants approved. New/inactive unpaid registrations stay pending.
UPDATE public.restaurants
SET approval_status = CASE
      WHEN is_active = true OR paid_until IS NOT NULL THEN 'approved'
      ELSE 'pending'
    END,
    approved_at = CASE
      WHEN is_active = true OR paid_until IS NOT NULL THEN COALESCE(approved_at, created_at, now())
      ELSE NULL
    END
WHERE approval_status IS NULL OR approval_status NOT IN ('pending', 'approved', 'rejected')
   OR (approval_status = 'pending' AND (is_active = true OR paid_until IS NOT NULL));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'restaurants_approval_status_check'
      AND conrelid = 'public.restaurants'::regclass
  ) THEN
    ALTER TABLE public.restaurants
      ADD CONSTRAINT restaurants_approval_status_check
      CHECK (approval_status IN ('pending', 'approved', 'rejected'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS restaurants_approval_status_idx
  ON public.restaurants (approval_status, created_at DESC);

-- Ensure the Free Demo plan exists. Existing plan settings are not overwritten.
INSERT INTO public.plans (id, name, price_inr, custom_domain, max_tables, duration_days)
VALUES ('demo', 'Free Demo', 0, false, NULL, 15)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.caffcrew_enforce_restaurant_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  caller_is_platform_admin boolean := false;
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Every new signup starts as a request, never as a live restaurant.
    NEW.approval_status := 'pending';
    NEW.is_active := false;
    NEW.paid_until := NULL;
    NEW.approved_at := NULL;
    NEW.approved_by := NULL;
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.platform_admins pa
    WHERE pa.user_id = auth.uid()
  ) INTO caller_is_platform_admin;

  IF (NEW.approval_status IS DISTINCT FROM OLD.approval_status
      OR NEW.is_active IS DISTINCT FROM OLD.is_active
      OR NEW.paid_until IS DISTINCT FROM OLD.paid_until)
     AND NOT caller_is_platform_admin THEN
    RAISE EXCEPTION 'Only a Super Admin can approve, activate, suspend or change a restaurant plan period';
  END IF;

  IF NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN
    IF NEW.approval_status = 'approved' THEN
      NEW.approved_at := now();
      NEW.approved_by := auth.uid();
    ELSIF NEW.approval_status IN ('pending', 'rejected') THEN
      NEW.is_active := false;
      NEW.paid_until := NULL;
      NEW.approved_at := NULL;
      NEW.approved_by := NULL;
    END IF;
  END IF;

  -- A pending/rejected restaurant cannot be activated by toggling is_active alone.
  IF NEW.is_active = true AND NEW.approval_status <> 'approved' THEN
    RAISE EXCEPTION 'Restaurant requires Super Admin approval before activation';
  END IF;

  -- Approval itself must be made by a platform administrator.
  IF OLD.approval_status <> 'approved'
     AND NEW.approval_status = 'approved'
     AND NOT caller_is_platform_admin THEN
    RAISE EXCEPTION 'Only a Super Admin can approve a restaurant';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_caffcrew_enforce_restaurant_approval ON public.restaurants;
CREATE TRIGGER trg_caffcrew_enforce_restaurant_approval
BEFORE INSERT OR UPDATE
ON public.restaurants
FOR EACH ROW
EXECUTE FUNCTION public.caffcrew_enforce_restaurant_approval();

COMMIT;

-- Expected Super Admin approval update (the website performs this after confirmation):
-- UPDATE public.restaurants
-- SET approval_status = 'approved', is_active = true,
--     plan_id = 'demo', paid_until = (CURRENT_DATE + 15)
-- WHERE id = '<restaurant-uuid>';
