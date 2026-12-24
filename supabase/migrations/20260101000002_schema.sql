-- =============================================================================
-- 02 · Portfolio schema
-- Normalized PostgreSQL schema. Every content table uses UUID primary keys,
-- timestamps, and display_order / visibility flags where applicable.
-- Binary files are stored in Supabase Storage; only URLs and metadata live here.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Singleton content: website settings, hero profile, about
-- -----------------------------------------------------------------------------
create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  site_name text not null default 'Portfolio' check (char_length(site_name) between 1 and 80),
  site_logo_url text,
  favicon_url text,
  primary_color text not null default '#1f6b57' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  default_theme text not null default 'dark' check (default_theme in ('light', 'dark', 'system')),
  seo_title text not null default '' check (char_length(seo_title) <= 120),
  seo_description text not null default '' check (char_length(seo_description) <= 320),
  og_image_url text,
  contact_email text not null default '' check (contact_email = '' or contact_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  contact_phone text not null default '',
  location text not null default '',
  footer_heading text not null default '',
  footer_description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  full_name text not null default '' check (char_length(full_name) <= 120),
  professional_title text not null default '' check (char_length(professional_title) <= 160),
  short_intro text not null default '' check (char_length(short_intro) <= 700),
  location text not null default '' check (char_length(location) <= 160),
  availability_status boolean not null default true,
  availability_label text not null default 'Available for new opportunities' check (char_length(availability_label) <= 120),
  typing_titles text[] not null default '{}',
  profile_image_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.about (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  heading text not null default '' check (char_length(heading) <= 240),
  bio text not null default '',
  background text not null default '',
  interests text[] not null default '{}',
  image_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.about_stats (
  id uuid primary key default gen_random_uuid(),
  about_id uuid not null references public.about (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  value text not null check (char_length(value) between 1 and 40),
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index about_stats_about_order_idx on public.about_stats (about_id, display_order);

-- -----------------------------------------------------------------------------
-- Skills
-- -----------------------------------------------------------------------------
create table public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '' check (char_length(description) <= 300),
  display_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.skill_categories (id) on delete set null,
  name text not null check (char_length(name) between 1 and 100),
  icon text not null default '' check (char_length(icon) <= 60),
  icon_url text,
  proficiency smallint check (proficiency is null or (proficiency between 0 and 100)),
  display_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index skills_category_order_idx on public.skills (category_id, display_order);

-- -----------------------------------------------------------------------------
-- Experience & education
-- -----------------------------------------------------------------------------
create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  company_name text not null check (char_length(company_name) between 1 and 160),
  position text not null check (char_length(position) between 1 and 160),
  employment_type text not null default '' check (char_length(employment_type) <= 80),
  location text not null default '' check (char_length(location) <= 160),
  start_date date not null,
  end_date date,
  is_current boolean not null default false,
  description text not null default '',
  responsibilities text[] not null default '{}',
  technologies text[] not null default '{}',
  company_logo_url text,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint experiences_dates_check check (end_date is null or end_date >= start_date),
  constraint experiences_current_has_no_end_check check (not is_current or end_date is null)
);

create index experiences_order_idx on public.experiences (display_order, start_date desc);

create table public.education (
  id uuid primary key default gen_random_uuid(),
  institution_name text not null check (char_length(institution_name) between 1 and 180),
  degree text not null check (char_length(degree) between 1 and 160),
  field_of_study text not null default '' check (char_length(field_of_study) <= 160),
  start_date date not null,
  end_date date,
  grade text not null default '' check (char_length(grade) <= 80),
  description text not null default '',
  institution_logo_url text,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint education_dates_check check (end_date is null or end_date >= start_date)
);

create index education_order_idx on public.education (display_order, start_date desc);

-- -----------------------------------------------------------------------------
-- Certifications
-- -----------------------------------------------------------------------------
create table public.certifications (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 180),
  issuing_organization text not null check (char_length(issuing_organization) between 1 and 180),
  issue_date date not null,
  expiration_date date,
  credential_id text not null default '' check (char_length(credential_id) <= 160),
  credential_url text not null default '',
  image_url text,
  organization_logo_url text,
  description text not null default '',
  is_featured boolean not null default false,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint certifications_dates_check check (expiration_date is null or expiration_date >= issue_date)
);

create index certifications_order_idx on public.certifications (display_order, issue_date desc);

-- -----------------------------------------------------------------------------
-- Projects & project screenshots
-- -----------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120),
  short_description text not null default '' check (char_length(short_description) <= 360),
  detailed_description text not null default '',
  cover_image_url text,
  technologies text[] not null default '{}',
  github_url text not null default '',
  live_url text not null default '',
  category text not null default '' check (char_length(category) <= 80),
  completion_date date,
  is_featured boolean not null default false,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_order_idx on public.projects (display_order, completion_date desc);
create index projects_category_idx on public.projects (category);

create table public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  image_url text not null,
  caption text not null default '' check (char_length(caption) <= 240),
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index project_images_project_order_idx on public.project_images (project_id, display_order);

-- -----------------------------------------------------------------------------
-- Gallery
-- -----------------------------------------------------------------------------
create table public.gallery_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  title text not null default '' check (char_length(title) <= 140),
  caption text not null default '' check (char_length(caption) <= 400),
  category_id uuid references public.gallery_categories (id) on delete set null,
  image_url text not null,
  uploaded_at timestamptz not null default now(),
  is_featured boolean not null default false,
  is_visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index gallery_images_category_order_idx on public.gallery_images (category_id, display_order);
create index gallery_images_visible_idx on public.gallery_images (is_visible, display_order);

-- -----------------------------------------------------------------------------
-- Achievements, activities & social links
-- -----------------------------------------------------------------------------
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 180),
  description text not null default '',
  category text not null default 'other'
    check (category in ('award', 'competition', 'hackathon', 'leadership', 'volunteering', 'community', 'other')),
  date date,
  organization text not null default '' check (char_length(organization) <= 180),
  image_url text,
  external_url text not null default '',
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index achievements_order_idx on public.achievements (display_order, date desc);

create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (char_length(platform) between 1 and 60),
  label text not null default '' check (char_length(label) <= 80),
  url text not null check (char_length(url) between 1 and 500),
  icon text not null default '' check (char_length(icon) <= 60),
  display_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Contact inbox
-- -----------------------------------------------------------------------------
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  subject text not null check (char_length(subject) between 2 and 200),
  message text not null check (char_length(message) between 10 and 5000),
  is_read boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index contact_messages_inbox_idx on public.contact_messages (is_archived, is_read, created_at desc);
create index contact_messages_email_rate_idx on public.contact_messages (lower(email), created_at desc);

-- -----------------------------------------------------------------------------
-- Navigation, section ordering & visibility
-- -----------------------------------------------------------------------------
create table public.navigation_items (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(label) between 1 and 60),
  href text not null check (char_length(href) between 1 and 500),
  display_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.section_settings (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique check (section_key ~ '^[a-z][a-z0-9_-]{1,40}$'),
  label text not null check (char_length(label) between 1 and 80),
  is_visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Media metadata & resumes (files live in Supabase Storage, never in Postgres)
-- -----------------------------------------------------------------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  bucket text not null check (bucket in ('profile', 'certifications', 'projects', 'gallery', 'resumes', 'organizations')),
  path text not null,
  url text not null,
  file_name text not null check (char_length(file_name) between 1 and 255),
  mime_type text not null default '' check (char_length(mime_type) <= 120),
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  folder text not null default '' check (char_length(folder) <= 120),
  uploaded_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (bucket, path)
);

create index media_created_idx on public.media (created_at desc);

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  file_name text not null check (char_length(file_name) between 1 and 255),
  file_path text not null unique,
  file_size bigint not null default 0 check (file_size >= 0),
  mime_type text not null default 'application/pdf' check (mime_type = 'application/pdf'),
  is_active boolean not null default false,
  uploaded_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- At most one active resume can exist at any time.
create unique index resumes_single_active_idx on public.resumes (is_active) where is_active = true;

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------
create trigger site_settings_set_updated_at before update on public.site_settings for each row execute function public.set_updated_at();
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger about_set_updated_at before update on public.about for each row execute function public.set_updated_at();
create trigger about_stats_set_updated_at before update on public.about_stats for each row execute function public.set_updated_at();
create trigger skill_categories_set_updated_at before update on public.skill_categories for each row execute function public.set_updated_at();
create trigger skills_set_updated_at before update on public.skills for each row execute function public.set_updated_at();
create trigger experiences_set_updated_at before update on public.experiences for each row execute function public.set_updated_at();
create trigger education_set_updated_at before update on public.education for each row execute function public.set_updated_at();
create trigger certifications_set_updated_at before update on public.certifications for each row execute function public.set_updated_at();
create trigger projects_set_updated_at before update on public.projects for each row execute function public.set_updated_at();
create trigger project_images_set_updated_at before update on public.project_images for each row execute function public.set_updated_at();
create trigger gallery_categories_set_updated_at before update on public.gallery_categories for each row execute function public.set_updated_at();
create trigger gallery_images_set_updated_at before update on public.gallery_images for each row execute function public.set_updated_at();
create trigger achievements_set_updated_at before update on public.achievements for each row execute function public.set_updated_at();
create trigger social_links_set_updated_at before update on public.social_links for each row execute function public.set_updated_at();
create trigger contact_messages_set_updated_at before update on public.contact_messages for each row execute function public.set_updated_at();
create trigger navigation_items_set_updated_at before update on public.navigation_items for each row execute function public.set_updated_at();
create trigger section_settings_set_updated_at before update on public.section_settings for each row execute function public.set_updated_at();
create trigger resumes_set_updated_at before update on public.resumes for each row execute function public.set_updated_at();
