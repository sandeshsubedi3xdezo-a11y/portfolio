-- =============================================================================
-- 05 · API functions
-- Public RPCs, admin RPCs and the controlled contact-form write path.
-- All functions pin search_path = '' and are SECURITY DEFINER so they behave
-- consistently regardless of the caller's table privileges.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- get_portfolio(p_preview)
-- One request returns all public content in display order. When p_preview is
-- true (administrators only) unpublished and hidden rows are included.
-- -----------------------------------------------------------------------------
create or replace function public.get_portfolio(p_preview boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if p_preview and not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'settings', (
      select to_jsonb(s) from (
        select id, site_name, site_logo_url, favicon_url, primary_color, default_theme,
               seo_title, seo_description, og_image_url, contact_email, contact_phone,
               location, footer_heading, footer_description, created_at, updated_at
        from public.site_settings
        order by created_at
        limit 1
      ) s
    ),
    'profile', (
      select to_jsonb(p) from (
        select id, full_name, professional_title, short_intro, location, availability_status,
               availability_label, typing_titles, profile_image_url, is_published, created_at, updated_at
        from public.profiles
        where p_preview or is_published
        order by created_at
        limit 1
      ) p
    ),
    'about', (
      select to_jsonb(a) || jsonb_build_object(
        'stats',
        coalesce((
          select jsonb_agg(to_jsonb(st) order by st.display_order, st.created_at)
          from (
            select id, about_id, label, value, display_order, created_at
            from public.about_stats
            where about_id = a.id
          ) st
        ), '[]'::jsonb)
      )
      from (
        select id, heading, bio, background, interests, image_url, is_published, created_at, updated_at
        from public.about
        where p_preview or is_published
        order by created_at
        limit 1
      ) a
    ),
    'skill_categories', coalesce((
      select jsonb_agg(to_jsonb(c) order by c.display_order, c.created_at)
      from (
        select id, name, slug, description, display_order, is_visible, created_at, updated_at
        from public.skill_categories
        where p_preview or is_visible
      ) c
    ), '[]'::jsonb),
    'skills', coalesce((
      select jsonb_agg(to_jsonb(sk) order by sk.display_order, sk.created_at)
      from (
        select id, category_id, name, icon, icon_url, proficiency, display_order, is_visible, created_at, updated_at
        from public.skills
        where p_preview or (
          is_visible and (
            category_id is null or exists (
              select 1 from public.skill_categories c
              where c.id = skills.category_id and c.is_visible
            )
          )
        )
      ) sk
    ), '[]'::jsonb),
    'experiences', coalesce((
      select jsonb_agg(to_jsonb(e) order by e.display_order, e.created_at)
      from (
        select id, company_name, position, employment_type, location, start_date, end_date,
               is_current, description, responsibilities, technologies, company_logo_url,
               display_order, is_published, created_at, updated_at
        from public.experiences
        where p_preview or is_published
      ) e
    ), '[]'::jsonb),
    'education', coalesce((
      select jsonb_agg(to_jsonb(ed) order by ed.display_order, ed.created_at)
      from (
        select id, institution_name, degree, field_of_study, start_date, end_date, grade,
               description, institution_logo_url, display_order, is_published, created_at, updated_at
        from public.education
        where p_preview or is_published
      ) ed
    ), '[]'::jsonb),
    'certifications', coalesce((
      select jsonb_agg(to_jsonb(ce) order by ce.display_order, ce.created_at)
      from (
        select id, title, issuing_organization, issue_date, expiration_date, credential_id,
               credential_url, image_url, organization_logo_url, description, is_featured,
               display_order, is_published, created_at, updated_at
        from public.certifications
        where p_preview or is_published
      ) ce
    ), '[]'::jsonb),
    'projects', coalesce((
      select jsonb_agg(
        to_jsonb(pr) || jsonb_build_object(
          'images',
          coalesce((
            select jsonb_agg(to_jsonb(pi) order by pi.display_order, pi.created_at)
            from (
              select id, project_id, image_url, caption, display_order, created_at
              from public.project_images
              where project_id = pr.id
            ) pi
          ), '[]'::jsonb)
        )
        order by pr.display_order, pr.created_at
      )
      from (
        select id, title, slug, short_description, detailed_description, cover_image_url,
               technologies, github_url, live_url, category, completion_date, is_featured,
               display_order, is_published, created_at, updated_at
        from public.projects
        where p_preview or is_published
      ) pr
    ), '[]'::jsonb),
    'gallery_categories', coalesce((
      select jsonb_agg(to_jsonb(gc) order by gc.display_order, gc.created_at)
      from (
        select id, name, slug, display_order, created_at, updated_at
        from public.gallery_categories
      ) gc
    ), '[]'::jsonb),
    'gallery_images', coalesce((
      select jsonb_agg(to_jsonb(gi) order by gi.display_order, gi.created_at)
      from (
        select id, title, caption, category_id, image_url, uploaded_at, is_featured,
               is_visible, display_order, created_at, updated_at
        from public.gallery_images
        where p_preview or is_visible
      ) gi
    ), '[]'::jsonb),
    'achievements', coalesce((
      select jsonb_agg(to_jsonb(ac) order by ac.display_order, ac.created_at)
      from (
        select id, title, description, category, date, organization, image_url, external_url,
               display_order, is_published, created_at, updated_at
        from public.achievements
        where p_preview or is_published
      ) ac
    ), '[]'::jsonb),
    'social_links', coalesce((
      select jsonb_agg(to_jsonb(sl) order by sl.display_order, sl.created_at)
      from (
        select id, platform, label, url, icon, display_order, is_visible, created_at, updated_at
        from public.social_links
        where p_preview or is_visible
      ) sl
    ), '[]'::jsonb),
    'navigation_items', coalesce((
      select jsonb_agg(to_jsonb(n) order by n.display_order, n.created_at)
      from (
        select id, label, href, display_order, is_visible, created_at, updated_at
        from public.navigation_items
        where p_preview or is_visible
      ) n
    ), '[]'::jsonb),
    'section_settings', coalesce((
      select jsonb_agg(to_jsonb(sec) order by sec.display_order, sec.created_at)
      from (
        select id, section_key, label, is_visible, display_order, created_at, updated_at
        from public.section_settings
        where p_preview or is_visible
      ) sec
    ), '[]'::jsonb),
    'resume', (
      select to_jsonb(r) from (
        select id, file_name, file_path, file_size, mime_type, is_active, created_at, updated_at
        from public.resumes
        where p_preview or is_active
        order by is_active desc, created_at desc
        limit 1
      ) r
    )
  ) into result;

  return result;
end;
$$;

comment on function public.get_portfolio(boolean) is 'Returns all portfolio content in one payload. p_preview=true requires an administrator.';

-- -----------------------------------------------------------------------------
-- get_project(p_slug, p_preview)
-- Single-request project detail with screenshots.
-- -----------------------------------------------------------------------------
create or replace function public.get_project(p_slug text, p_preview boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if p_preview and not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  select to_jsonb(pr) || jsonb_build_object(
    'images',
    coalesce((
      select jsonb_agg(to_jsonb(pi) order by pi.display_order, pi.created_at)
      from (
        select id, project_id, image_url, caption, display_order, created_at
        from public.project_images
        where project_id = pr.id
      ) pi
    ), '[]'::jsonb)
  )
  into result
  from (
    select id, title, slug, short_description, detailed_description, cover_image_url,
           technologies, github_url, live_url, category, completion_date, is_featured,
           display_order, is_published, created_at, updated_at
    from public.projects
    where slug = p_slug and (p_preview or is_published)
    limit 1
  ) pr;

  return result;
end;
$$;

comment on function public.get_project(text, boolean) is 'Returns one project with its screenshots. Draft projects require an administrator and p_preview=true.';

-- -----------------------------------------------------------------------------
-- submit_contact_message(...)
-- The ONLY write path for public contact submissions. Validates input and
-- applies a lightweight per-email rate limit. Returns the new row id.
-- -----------------------------------------------------------------------------
create or replace function public.submit_contact_message(
  p_name text,
  p_email text,
  p_subject text,
  p_message text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_subject text := btrim(coalesce(p_subject, ''));
  v_message text := btrim(coalesce(p_message, ''));
  v_recent integer;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'Please enter a name between 2 and 120 characters.' using errcode = '22023';
  end if;

  if char_length(v_email) > 254 or v_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Please enter a valid email address.' using errcode = '22023';
  end if;

  if char_length(v_subject) < 2 or char_length(v_subject) > 200 then
    raise exception 'Please enter a subject between 2 and 200 characters.' using errcode = '22023';
  end if;

  if char_length(v_message) < 10 or char_length(v_message) > 5000 then
    raise exception 'Please enter a message between 10 and 5000 characters.' using errcode = '22023';
  end if;

  select count(*) into v_recent
  from public.contact_messages
  where lower(email) = v_email
    and created_at > now() - interval '15 minutes';

  if v_recent >= 3 then
    raise exception 'Too many messages sent recently. Please try again in a few minutes.' using errcode = 'P0001';
  end if;

  insert into public.contact_messages (name, email, subject, message)
  values (v_name, v_email, v_subject, v_message)
  returning id into v_id;

  return v_id;
end;
$$;

comment on function public.submit_contact_message(text, text, text, text) is 'Validated public contact-form submission endpoint.';

-- -----------------------------------------------------------------------------
-- admin_reorder(p_table, p_ids)
-- Atomically assigns display_order (10, 20, 30 …) to the supplied ids.
-- Table names are validated against an allow-list before dynamic SQL runs.
-- -----------------------------------------------------------------------------
create or replace function public.admin_reorder(p_table text, p_ids uuid[])
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_table text;
  i integer;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  case p_table
    when 'about_stats' then v_table := 'about_stats';
    when 'skill_categories' then v_table := 'skill_categories';
    when 'skills' then v_table := 'skills';
    when 'experiences' then v_table := 'experiences';
    when 'education' then v_table := 'education';
    when 'certifications' then v_table := 'certifications';
    when 'projects' then v_table := 'projects';
    when 'project_images' then v_table := 'project_images';
    when 'gallery_categories' then v_table := 'gallery_categories';
    when 'gallery_images' then v_table := 'gallery_images';
    when 'achievements' then v_table := 'achievements';
    when 'social_links' then v_table := 'social_links';
    when 'navigation_items' then v_table := 'navigation_items';
    when 'section_settings' then v_table := 'section_settings';
    else
      raise exception 'Unknown or unsupported table: %', p_table using errcode = '22023';
  end case;

  if p_ids is null then
    return;
  end if;

  for i in 1..coalesce(array_length(p_ids, 1), 0) loop
    execute format('update public.%I set display_order = $1, updated_at = now() where id = $2', v_table)
      using i * 10, p_ids[i];
  end loop;
end;
$$;

comment on function public.admin_reorder(text, uuid[]) is 'Reorders rows in a whitelisted content table. Administrators only.';

-- -----------------------------------------------------------------------------
-- admin_activate_resume(p_id)
-- Atomically promotes one résumé to active while deactivating the previous one,
-- preserving the single-active-resume unique index.
-- -----------------------------------------------------------------------------
create or replace function public.admin_activate_resume(p_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if not exists (select 1 from public.resumes where id = p_id) then
    raise exception 'Resume not found' using errcode = 'P0002';
  end if;

  update public.resumes set is_active = false, updated_at = now() where is_active = true and id <> p_id;
  update public.resumes set is_active = true, updated_at = now() where id = p_id and is_active = false;
end;
$$;

comment on function public.admin_activate_resume(uuid) is 'Makes one résumé active and deactivates the previous active résumé atomically.';

-- -----------------------------------------------------------------------------
-- get_media_usage()
-- Reports how many content fields reference each media URL/path so the admin
-- media library can safely allow deletion of unused uploads only.
-- -----------------------------------------------------------------------------
create or replace function public.get_media_usage()
returns table (media_id uuid, usage_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  m record;
  n bigint;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  for m in select id, url, path from public.media loop
    select
      (select count(*) from public.profiles where profile_image_url = m.url) +
      (select count(*) from public.about where image_url = m.url) +
      (select count(*) from public.site_settings
        where site_logo_url = m.url or favicon_url = m.url or og_image_url = m.url) +
      (select count(*) from public.skills where icon_url = m.url) +
      (select count(*) from public.experiences where company_logo_url = m.url) +
      (select count(*) from public.education where institution_logo_url = m.url) +
      (select count(*) from public.certifications
        where image_url = m.url or organization_logo_url = m.url) +
      (select count(*) from public.projects where cover_image_url = m.url) +
      (select count(*) from public.project_images where image_url = m.url) +
      (select count(*) from public.gallery_images where image_url = m.url) +
      (select count(*) from public.achievements where image_url = m.url) +
      (select count(*) from public.resumes where file_path = m.path)
    into n;

    media_id := m.id;
    usage_count := n;
    return next;
  end loop;
end;
$$;

comment on function public.get_media_usage() is 'Counts references to each uploaded media item. Administrators only.';
