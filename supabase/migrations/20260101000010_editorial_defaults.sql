-- Editorial defaults + cutout portrait support.
-- Apply after 09_jade_defaults.sql.

-- Portrait presentation: 'photo' fills the frame with object-cover; 'cutout'
-- is a transparent-background PNG/WebP shown freestanding in the hero stage.
alter table public.profiles
  add column if not exists portrait_style text not null default 'photo';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_portrait_style_check'
  ) then
    alter table public.profiles
      add constraint profiles_portrait_style_check
      check (portrait_style in ('photo', 'cutout'));
  end if;
end
$$;

-- Editorial brick accent as the first-run default. Existing installs still on
-- the previous template jade move across; custom administrator accents remain.
alter table public.site_settings
  alter column primary_color set default '#b4432f';

update public.site_settings
set primary_color = '#b4432f'
where primary_color = '#0f6b57';

-- Refresh get_portfolio so the public payload includes portrait_style.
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
               availability_label, typing_titles, profile_image_url, portrait_style,
               is_published, created_at, updated_at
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

comment on column public.profiles.portrait_style is 'Hero portrait presentation: photo (object-cover frame) or cutout (transparent PNG/WebP stage).';
