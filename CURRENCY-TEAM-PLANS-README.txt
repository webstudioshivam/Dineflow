CAFFCREW - CURRENCY / MENU SEARCH / SUPER ADMIN SETTINGS UPDATE
================================================================
1. Supabase > SQL Editor > run  supabase-currency-team-plans.sql  (once).
2. Upload the files of this folder to the repository and push.

WHAT CHANGED
- Website pricing (and the SEO pages) show the $ icon instead of the rupee icon. Amounts are unchanged.
- Admin > Menu > "Currency": each restaurant picks its currency. Menu, order page, bill PDF, kitchen, floor,
  dashboard, analytics and settings all follow it automatically (guests see the owner's currency).
- Admin > Menu > Dishes: search bar, category chips and category groups (tap a category title to fold it).
  After saving a dish the page scrolls back to that dish.
- Super Admin > Settings:
    * Plans: edit name / price / duration / max tables / custom domain, add or delete plans.
      The website pricing section reads these values.
    * Team: add, edit, reorder, delete members with name, role and photo (upload or link).
      The "Our Team" section of the website reads this list.
- New file js/currency.js (the list of currencies lives there).
