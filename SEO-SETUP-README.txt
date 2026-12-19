CAFFCREW SEO UPGRADE — DEPLOYMENT NOTES

Primary website: https://caffcrew.radhivam.store/

WHAT WAS ADDED
- Homepage title, description, canonical URL, social sharing metadata and favicon references.
- Organization, WebSite, SoftwareApplication and FAQ structured data on the homepage.
- Five focused, original landing pages for cafe digital menus, restaurant digital menus, Cafe OS, Restaurant OS and QR menus.
- Page-specific titles, descriptions, canonical URLs, social metadata, internal links and FAQ structured data.
- robots.txt and sitemap.xml.
- noindex directives for account, dashboard, kitchen, order and admin pages.
- Compact links to the new SEO landing pages in the existing homepage footer.

DEPLOYMENT
1. Upload the contents of this ZIP to the ROOT of the existing GitHub Pages repository (keep the existing CNAME file).
2. Wait for GitHub Pages deployment to finish.
3. Open https://caffcrew.radhivam.store/robots.txt and https://caffcrew.radhivam.store/sitemap.xml to confirm both load.
4. In Google Search Console, add/verify the URL-prefix property https://caffcrew.radhivam.store/.
5. Submit sitemap.xml in Search Console.
6. Use URL Inspection to request indexing for the homepage and each of the five landing pages.

IMPORTANT
- Search indexing and ranking are not guaranteed and can take time.
- The phrase “free” is described accurately as a 15-day free demo, not a permanently free plan.
- The Cafe OS / Restaurant OS pages explain that CaffCrew is web software, not a device operating system.
- robots.txt and noindex are search-engine directives, not access control. Keep authentication and database security enforced by the app/backend.
- Confirm all plan prices and feature descriptions before publishing if the business offer has changed.


ACCOUNT APPROVAL UPDATE
-----------------------
New restaurant registrations remain pending and inactive until a Super Admin approves a plan. The 15-day free demo starts on the date of Super Admin approval, not on signup. Paid-plan activation also records approval.

Before deploying this version, run the SQL migration file: supabase-approval-migration.sql in the Supabase SQL Editor. The migration adds approval fields and a database trigger that forces new restaurants to pending/inactive and prevents activation without Super Admin approval. Existing active or previously paid restaurants are retained as approved.
