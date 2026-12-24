-- =============================================================================
-- 07 · Privileges
-- Explicit grants so the API roles work on a fresh Supabase project.
-- Table privileges are always combined with Row Level Security.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Publicly readable tables ------------------------------------------------
grant select on table
  public.site_settings,
  public.profiles,
  public.about,
  public.about_stats,
  public.skill_categories,
  public.skills,
  public.experiences,
  public.education,
  public.certifications,
  public.projects,
  public.project_images,
  public.gallery_categories,
  public.gallery_images,
  public.achievements,
  public.social_links,
  public.navigation_items,
  public.section_settings,
  public.resumes
to anon, authenticated;

-- Admin-managed tables (RLS restricts writes to public.is_admin()) ----------
grant insert, update, delete on table
  public.site_settings,
  public.profiles,
  public.about,
  public.about_stats,
  public.skill_categories,
  public.skills,
  public.experiences,
  public.education,
  public.certifications,
  public.projects,
  public.project_images,
  public.gallery_categories,
  public.gallery_images,
  public.achievements,
  public.social_links,
  public.navigation_items,
  public.section_settings,
  public.resumes
to authenticated;

-- Contact inbox: admins may read, update flags and delete. Nobody inserts
-- directly; public.submit_contact_message() is the only write path.
revoke all on table public.contact_messages from anon, authenticated;
grant select, update, delete on table public.contact_messages to authenticated;

-- Media metadata: admins only, no anon access.
revoke all on table public.media from anon, authenticated;
grant select, insert, update, delete on table public.media to authenticated;

-- Administrator allow-list: not accessible through the API at all.
revoke all on table public.admin_users from anon, authenticated;

-- Service role (used only by trusted server-side tooling) -------------------
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Function privileges ------------------------------------------------------
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

revoke all on function public.get_portfolio(boolean) from public;
grant execute on function public.get_portfolio(boolean) to anon, authenticated, service_role;

revoke all on function public.get_project(text, boolean) from public;
grant execute on function public.get_project(text, boolean) to anon, authenticated, service_role;

revoke all on function public.submit_contact_message(text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text) to anon, authenticated, service_role;

revoke all on function public.admin_reorder(text, uuid[]) from public, anon;
grant execute on function public.admin_reorder(text, uuid[]) to authenticated, service_role;

revoke all on function public.admin_activate_resume(uuid) from public, anon;
grant execute on function public.admin_activate_resume(uuid) to authenticated, service_role;

revoke all on function public.get_media_usage() from public, anon;
grant execute on function public.get_media_usage() to authenticated, service_role;
