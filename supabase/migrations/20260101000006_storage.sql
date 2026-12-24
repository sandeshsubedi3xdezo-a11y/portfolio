-- =============================================================================
-- 06 · Storage buckets & policies
-- Buckets: profile, certifications, projects, gallery, resumes, organizations
-- Files are public-read for portfolio delivery. Uploads, overwrites and deletes
-- are restricted to administrators. Never upload private or sensitive documents.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('profile',        'profile',        true, 5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']),
  ('certifications', 'certifications', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'application/pdf']),
  ('projects',       'projects',       true, 5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']),
  ('gallery',        'gallery',        true, 5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']),
  ('resumes',        'resumes',        true, 10485760, array['application/pdf']),
  ('organizations',  'organizations',  true, 5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can read portfolio files"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('profile', 'certifications', 'projects', 'gallery', 'resumes', 'organizations'));

create policy "Admins can upload portfolio files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('profile', 'certifications', 'projects', 'gallery', 'resumes', 'organizations')
    and public.is_admin()
  );

create policy "Admins can update portfolio files"
  on storage.objects for update to authenticated
  using (
    bucket_id in ('profile', 'certifications', 'projects', 'gallery', 'resumes', 'organizations')
    and public.is_admin()
  )
  with check (
    bucket_id in ('profile', 'certifications', 'projects', 'gallery', 'resumes', 'organizations')
    and public.is_admin()
  );

create policy "Admins can delete portfolio files"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('profile', 'certifications', 'projects', 'gallery', 'resumes', 'organizations')
    and public.is_admin()
  );
