# Masters FC admin setup

The admin interface is `admin.html` on the `admin-ui` branch. It provides email/password sign-in, News and Squad management, a Gallery manager, upload-or-URL photo inputs, and pagination (8 records per admin list page). Public News shows 6 stories per page; the public Gallery shows 12 photos per page.

## One-time Supabase setup

1. Open the Supabase project configured in `supabase-config.js`.
2. In **SQL Editor**, run `supabase/schema.sql` if you have not already run it.
3. Run `supabase/gallery.sql` in the same project. This creates the gallery table and the public `site-gallery` image bucket; only admin users can upload or change content.
4. In **Authentication → Users**, create the admin user, then assign `role: admin` to `app_metadata` using a trusted Supabase admin/server process. Do not expose a service-role key in the browser.
5. Deploy the `admin-ui` branch and visit `/admin.html`.

## Using the gallery and photos

Open the Gallery tab in the admin. Add a caption and either choose an image file (up to 5 MB) or paste a publicly reachable HTTPS image URL, then save. Published photos appear on the public `/#gallery` page. News and squad photos likewise accept uploads or image URLs. Uploads require the one-time `supabase/gallery.sql` setup. Photo links must point directly to an image, not a general webpage or a private drive link.

The admin list pages show 8 items per page; the public News page shows 6 news stories (each with its own image) per page; the public Gallery page shows 12 photos per page. Pagination is responsive and controls are omitted where a list fits on one page.

## Security

- RLS lets visitors read published news, active squad entries, and published gallery photos. Only authenticated users with `app_metadata.role = 'admin'` can manage them.
- The public `site-gallery` bucket serves images publicly, but its storage policies permit only admins to upload/update/delete files.
- Never put a Supabase service-role key in client-side code.
