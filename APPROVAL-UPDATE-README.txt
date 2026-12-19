CAFFCREW — SUPER ADMIN APPROVAL UPDATE
======================================

WHAT CHANGED
------------
1. Every newly registered restaurant is created as PENDING and INACTIVE.
2. A free demo is not activated at registration.
3. Super Admin must click “Approve & start 15-day demo”.
4. The 15-day demo countdown begins on the approval date.
5. Paid plan activation also requires and records Super Admin approval.
6. Restaurant dashboard pages and public QR ordering require approval + active status.
7. The database trigger blocks direct activation or subscription-date changes by non-Super-Admins.

IMPORTANT — DATABASE FIRST
--------------------------
Before uploading the website files, open Supabase → SQL Editor and run:

  supabase-approval-migration.sql

This is an ADDITIVE migration. It adds approval_status, approved_at and approved_by to public.restaurants, ensures a Free Demo plan row exists if missing, and installs a trigger. Existing active or previously paid restaurants are preserved as approved. New registrations become pending/inactive.

The SQL schema pasted in the chat was marked “context only” and ended part-way through loyalty_notification_queue. This migration does not replace that schema and does not recreate your existing RPC functions or RLS policies. It relies on the public.restaurants, public.plans and public.platform_admins tables shown in the supplied schema.

DEPLOYMENT ORDER
----------------
1. Back up your current GitHub repository and Supabase database.
2. Run supabase-approval-migration.sql in Supabase SQL Editor.
3. Confirm the query completes successfully.
4. Upload the contents of this ZIP’s Dineflow-main folder to the repository root.
5. Commit/push and wait for GitHub Pages deployment.
6. Test a fresh registration: dashboard must show “Waiting for Super Admin approval”.
7. Sign in as a Super Admin and approve the restaurant using the demo or paid-plan button.
8. Confirm the demo begins only after approval and public QR menu is unavailable before approval.

SUPER ADMIN REQUIREMENT
----------------------
The approving account must already be listed in public.platform_admins. The migration does not add or promote any admin user.

ROLLBACK NOTE
-------------
Do not remove the new approval columns or trigger after deployment unless the website code is also rolled back. Removing them while this version is live will cause approval checks to fail.
