-- =============================================================================
-- 04 · Row Level Security
-- Visitors read only published / visible rows. Administrators (public.is_admin)
-- manage everything. Contact submissions are written exclusively through the
-- SECURITY DEFINER function public.submit_contact_message().
-- =============================================================================

alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.about enable row level security;
alter table public.about_stats enable row level security;
alter table public.skill_categories enable row level security;
alter table public.skills enable row level security;
alter table public.experiences enable row level security;
alter table public.education enable row level security;
alter table public.certifications enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;
alter table public.gallery_categories enable row level security;
alter table public.gallery_images enable row level security;
alter table public.achievements enable row level security;
alter table public.social_links enable row level security;
alter table public.contact_messages enable row level security;
alter table public.navigation_items enable row level security;
alter table public.section_settings enable row level security;
alter table public.media enable row level security;
alter table public.resumes enable row level security;

-- -----------------------------------------------------------------------------
-- Publicly readable singleton configuration
-- (No admin_users policy exists anywhere: the table is inaccessible via APIs.)
-- -----------------------------------------------------------------------------
create policy "Public reads site settings"
  on public.site_settings for select to anon, authenticated using (true);

create policy "Admins manage site settings"
  on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads published profile"
  on public.profiles for select to anon, authenticated using (is_published);

create policy "Admins manage profiles"
  on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads published about"
  on public.about for select to anon, authenticated using (is_published);

create policy "Admins manage about"
  on public.about for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads stats of published about"
  on public.about_stats for select to anon, authenticated
  using (exists (select 1 from public.about a where a.id = about_id and a.is_published));

create policy "Admins manage about stats"
  on public.about_stats for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Skills
-- -----------------------------------------------------------------------------
create policy "Public reads visible skill categories"
  on public.skill_categories for select to anon, authenticated using (is_visible);

create policy "Admins manage skill categories"
  on public.skill_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads visible skills"
  on public.skills for select to anon, authenticated using (is_visible);

create policy "Admins manage skills"
  on public.skills for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Experience & education
-- -----------------------------------------------------------------------------
create policy "Public reads published experiences"
  on public.experiences for select to anon, authenticated using (is_published);

create policy "Admins manage experiences"
  on public.experiences for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads published education"
  on public.education for select to anon, authenticated using (is_published);

create policy "Admins manage education"
  on public.education for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Certifications
-- -----------------------------------------------------------------------------
create policy "Public reads published certifications"
  on public.certifications for select to anon, authenticated using (is_published);

create policy "Admins manage certifications"
  on public.certifications for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Projects
-- -----------------------------------------------------------------------------
create policy "Public reads published projects"
  on public.projects for select to anon, authenticated using (is_published);

create policy "Admins manage projects"
  on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads images of published projects"
  on public.project_images for select to anon, authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.is_published));

create policy "Admins manage project images"
  on public.project_images for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Gallery
-- -----------------------------------------------------------------------------
create policy "Public reads gallery categories"
  on public.gallery_categories for select to anon, authenticated using (true);

create policy "Admins manage gallery categories"
  on public.gallery_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads visible gallery images"
  on public.gallery_images for select to anon, authenticated using (is_visible);

create policy "Admins manage gallery images"
  on public.gallery_images for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Achievements & social links
-- -----------------------------------------------------------------------------
create policy "Public reads published achievements"
  on public.achievements for select to anon, authenticated using (is_published);

create policy "Admins manage achievements"
  on public.achievements for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads visible social links"
  on public.social_links for select to anon, authenticated using (is_visible);

create policy "Admins manage social links"
  on public.social_links for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Contact inbox — SELECT/UPDATE/DELETE for admins only, no client INSERT policy.
-- Inserts happen through public.submit_contact_message().
-- -----------------------------------------------------------------------------
create policy "Admins read contact messages"
  on public.contact_messages for select to authenticated using (public.is_admin());

create policy "Admins update contact messages"
  on public.contact_messages for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admins delete contact messages"
  on public.contact_messages for delete to authenticated using (public.is_admin());

-- -----------------------------------------------------------------------------
-- Navigation & sections
-- -----------------------------------------------------------------------------
create policy "Public reads visible navigation items"
  on public.navigation_items for select to anon, authenticated using (is_visible);

create policy "Admins manage navigation items"
  on public.navigation_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads section settings"
  on public.section_settings for select to anon, authenticated using (is_visible);

create policy "Admins manage section settings"
  on public.section_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Media library (metadata) & resumes
-- -----------------------------------------------------------------------------
create policy "Admins manage media"
  on public.media for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public reads active resume"
  on public.resumes for select to anon, authenticated using (is_active);

create policy "Admins manage resumes"
  on public.resumes for all to authenticated using (public.is_admin()) with check (public.is_admin());
