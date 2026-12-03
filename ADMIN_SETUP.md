# Masters FC admin setup

The admin interface is `admin.html` on the `admin-ui` branch. It provides email/password sign-in, a News editor (create, edit, publish/draft and delete), and a Squad editor (add, edit, activate/deactivate and delete). Fixtures and results remain managed by Google Sheets.

## One-time Supabase setup

1. Open the Supabase project already configured in `supabase-config.js`.
2. In **SQL Editor**, run the contents of [`supabase/schema.sql`](supabase/schema.sql). This creates the `news` and `squad` tables, indexes, grants and row-level security policies.
3. In **Authentication → Users**, create the admin user with the email/password they will use at `admin.html`. Keep public sign-up disabled.
4. Assign `role: admin` to that user in **app_metadata** using a trusted Supabase admin/server process. The SQL policies trust only `app_metadata`, not user-editable metadata. Do not put a service-role key in website files. Sign the user out and back in after changing the role.
5. Deploy the branch to the website host. Visit `/admin.html` to sign in. The existing public Supabase URL and publishable key are safe to expose; database policies enforce access.

The admin's daily workflow is: sign in, select **Add news** or **Add player**, fill in the form, and save. For photos, provide a publicly reachable HTTPS image URL. The public website reads published news and active squad members from Supabase; if the tables are empty or unavailable, it keeps showing its bundled fallback content. Images are linked by URL rather than uploaded by this first version.

## Database and security notes

- Run the schema only in the intended Supabase project.
- RLS lets visitors read published news and active squad entries; only an authenticated user whose signed JWT has `app_metadata.role = 'admin'` can manage records.
- Admin roles must be provisioned by a trusted owner/admin process, never by the browser. Do not expose a service-role key.
- Review Supabase Auth email/password settings and configure the production site's allowed redirect URLs.
