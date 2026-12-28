-- =============================================================================
-- 11 · Visitor analytics
-- Privacy-friendly page-view tracking for the public portfolio.
--
-- * No browser location permission is ever requested. Approximate location
--   comes from the browser's timezone (sent by the page) and, when the edge
--   proxy provides it, the country header on the request.
-- * Raw IP addresses and user agents are never stored. A keyed hash (with a
--   private database-side salt) is kept only to estimate unique visitors.
-- * Page views are written exclusively through public.track_page_view();
--   administrators read aggregated statistics through public.get_visitor_stats().
-- =============================================================================

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  viewed_at timestamptz not null default now(),
  path text not null,
  referrer_host text,
  country text,
  timezone text,
  language text,
  device text not null default 'desktop',
  browser text,
  visitor_key text not null
);

create index if not exists page_views_viewed_at_idx on public.page_views (viewed_at desc);
create index if not exists page_views_path_idx on public.page_views (path);
create index if not exists page_views_visitor_idx on public.page_views (visitor_key, viewed_at desc);

alter table public.page_views enable row level security;

-- Private salt used to hash visitor fingerprints. Never exposed through RLS
-- or table grants; only the SECURITY DEFINER tracking function reads it.
create table if not exists public.page_view_salt (
  id boolean primary key default true check (id),
  salt text not null
);

insert into public.page_view_salt (id, salt)
values (true, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (id) do nothing;

alter table public.page_view_salt enable row level security;

revoke all on table public.page_views, public.page_view_salt from public, anon, authenticated;
grant all on table public.page_views, public.page_view_salt to service_role;
grant usage, select on sequence public.page_views_id_seq to service_role;

-- -----------------------------------------------------------------------------
-- track_page_view(p_path, p_referrer, p_timezone, p_language)
-- Public write path for page views. Silently ignores invalid paths, admin
-- routes, bots and abusive bursts.
-- -----------------------------------------------------------------------------
create or replace function public.track_page_view(
  p_path text,
  p_referrer text default null,
  p_timezone text default null,
  p_language text default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  v_ua text := coalesce(v_headers->>'user-agent', '');
  v_ip text := btrim(split_part(coalesce(v_headers->>'x-forwarded-for', v_headers->>'cf-connecting-ip', ''), ',', 1));
  v_self_host text := lower(btrim(split_part(coalesce(v_headers->>'x-forwarded-host', v_headers->>'host', ''), ',', 1)));
  v_path text := left(split_part(split_part(btrim(coalesce(p_path, '')), '?', 1), '#', 1), 300);
  v_referrer text := left(btrim(coalesce(p_referrer, '')), 1000);
  v_ref_host text;
  v_country text := upper(btrim(coalesce(
    v_headers->>'cf-ipcountry',
    v_headers->>'x-country-code',
    v_headers->>'x-vercel-ip-country',
    v_headers->>'x-appengine-country',
    ''
  )));
  v_timezone text := left(btrim(coalesce(p_timezone, '')), 64);
  v_language text := left(btrim(coalesce(p_language, '')), 16);
  v_device text;
  v_browser text;
  v_salt text;
  v_key text;
  v_recent integer;
begin
  -- Valid public paths only; never record dashboard or preview traffic.
  if v_path = '' or left(v_path, 1) <> '/' then
    return;
  end if;
  if v_path like '/admin%' or left(v_path, 2) = '//' then
    return;
  end if;
  if v_path !~ '^/[A-Za-z0-9/_%.~-]*$' then
    return;
  end if;

  -- Ignore obvious bots, link-preview crawlers and automated browsers.
  if v_ua ~* '(bot|crawler|spider|slurp|bingpreview|facebookexternalhit|embedly|headlesschrome|lighthouse|pagespeed|pingdom|uptime)' then
    return;
  end if;

  v_country := case
    when v_country ~ '^[A-Z]{2}$' and v_country not in ('XX', 'T1') then v_country
    else null
  end;
  v_timezone := case when v_timezone ~ '^[A-Za-z0-9_+./-]+$' then v_timezone else null end;
  v_language := case when v_language ~ '^[A-Za-z0-9-]+$' then v_language else null end;

  v_self_host := split_part(v_self_host, ':', 1);
  v_ref_host := lower(split_part(coalesce((regexp_match(v_referrer, '^https?://([^/?#]+)'))[1], ''), ':', 1));
  if v_ref_host = '' or v_ref_host = v_self_host or v_ref_host in ('localhost', '127.0.0.1') then
    v_ref_host := null;
  end if;

  v_device := case
    when v_ua ~* 'ipad|tablet|playbook|silk' then 'tablet'
    when v_ua ~* 'mobi|android|iphone|ipod' then 'mobile'
    else 'desktop'
  end;

  v_browser := case
    when v_ua ~* 'edg/' then 'Edge'
    when v_ua ~* 'opr/|opera' then 'Opera'
    when v_ua ~* 'firefox/' then 'Firefox'
    when v_ua ~* 'chrome/|crios/' then 'Chrome'
    when v_ua ~* 'safari/' then 'Safari'
    else 'Other'
  end;

  select salt into v_salt from public.page_view_salt where id = true;
  v_key := md5(
    coalesce(v_salt, 'portfolio-analytics') || '|' ||
    coalesce(v_ip, '') || '|' ||
    coalesce(v_ua, '')
  );

  -- Lightweight flood guard: at most 120 page views per visitor per hour.
  select count(*) into v_recent
  from public.page_views
  where visitor_key = v_key and viewed_at > now() - interval '1 hour';

  if v_recent >= 120 then
    return;
  end if;

  insert into public.page_views (path, referrer_host, country, timezone, language, device, browser, visitor_key)
  values (v_path, v_ref_host, v_country, v_timezone, v_language, v_device, v_browser, v_key);
end;
$$;

comment on function public.track_page_view(text, text, text, text) is 'Records an anonymous public page view. No raw IP or user agent is stored.';

-- -----------------------------------------------------------------------------
-- get_visitor_stats(p_days)
-- Aggregated visitor statistics for the admin dashboard.
-- -----------------------------------------------------------------------------
create or replace function public.get_visitor_stats(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 365));
  v_today date := (now() at time zone 'UTC')::date;
  v_start date := v_today - (v_days - 1);
  v_since timestamptz := (v_start::timestamp at time zone 'UTC');
  v_today_start timestamptz := (v_today::timestamp at time zone 'UTC');
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'days', v_days,
    'range_start', to_char(v_start, 'YYYY-MM-DD'),
    'range_end', to_char(v_today, 'YYYY-MM-DD'),
    'total_views', (
      select count(*)::int from public.page_views where viewed_at >= v_since
    ),
    'unique_visitors', (
      select count(distinct visitor_key)::int from public.page_views where viewed_at >= v_since
    ),
    'views_today', (
      select count(*)::int from public.page_views where viewed_at >= v_today_start
    ),
    'unique_today', (
      select count(distinct visitor_key)::int from public.page_views where viewed_at >= v_today_start
    ),
    'all_time_views', (
      select count(*)::int from public.page_views
    ),
    'daily_views', (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'day', to_char(gs.day, 'YYYY-MM-DD'),
          'views', coalesce(pv.views, 0),
          'visitors', coalesce(pv.visitors, 0)
        ) order by gs.day
      ), '[]'::jsonb)
      from generate_series(v_start::timestamp, v_today::timestamp, interval '1 day') as gs(day)
      left join (
        select
          (viewed_at at time zone 'UTC')::date as day,
          count(*)::int as views,
          count(distinct visitor_key)::int as visitors
        from public.page_views
        where viewed_at >= v_since
        group by 1
      ) pv on pv.day = gs.day::date
    ),
    'top_pages', (
      select coalesce(jsonb_agg(jsonb_build_object('path', tp.path, 'views', tp.views, 'visitors', tp.visitors) order by tp.views desc, tp.path), '[]'::jsonb)
      from (
        select path, count(*)::int as views, count(distinct visitor_key)::int as visitors
        from public.page_views
        where viewed_at >= v_since
        group by path
        order by views desc, path
        limit 10
      ) tp
    ),
    'top_referrers', (
      select coalesce(jsonb_agg(jsonb_build_object('source', tr.source, 'views', tr.views, 'visitors', tr.visitors) order by tr.views desc, tr.source), '[]'::jsonb)
      from (
        select coalesce(referrer_host, 'Direct') as source, count(*)::int as views, count(distinct visitor_key)::int as visitors
        from public.page_views
        where viewed_at >= v_since
        group by 1
        order by views desc, source
        limit 8
      ) tr
    ),
    'locations', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'country', tl.country,
        'timezone', tl.timezone,
        'views', tl.views,
        'visitors', tl.visitors
      ) order by tl.views desc, tl.country, tl.timezone), '[]'::jsonb)
      from (
        select
          coalesce(country, '') as country,
          coalesce(timezone, '') as timezone,
          count(*)::int as views,
          count(distinct visitor_key)::int as visitors
        from public.page_views
        where viewed_at >= v_since
        group by 1, 2
        order by views desc, country, timezone
        limit 8
      ) tl
    ),
    'devices', (
      select coalesce(jsonb_agg(jsonb_build_object('device', td.device, 'views', td.views, 'visitors', td.visitors) order by td.views desc, td.device), '[]'::jsonb)
      from (
        select device, count(*)::int as views, count(distinct visitor_key)::int as visitors
        from public.page_views
        where viewed_at >= v_since
        group by device
        order by views desc, device
      ) td
    ),
    'browsers', (
      select coalesce(jsonb_agg(jsonb_build_object('browser', tb.browser, 'views', tb.views) order by tb.views desc, tb.browser), '[]'::jsonb)
      from (
        select coalesce(browser, 'Other') as browser, count(*)::int as views
        from public.page_views
        where viewed_at >= v_since
        group by 1
        order by views desc, browser
        limit 6
      ) tb
    ),
    'recent', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', rv.id,
        'viewed_at', rv.viewed_at,
        'path', rv.path,
        'referrer', rv.referrer_host,
        'country', rv.country,
        'timezone', rv.timezone,
        'device', rv.device,
        'browser', rv.browser
      ) order by rv.viewed_at desc), '[]'::jsonb)
      from (
        select id, viewed_at, path, referrer_host, country, timezone, device, browser
        from public.page_views
        where viewed_at >= v_since
        order by viewed_at desc
        limit 30
      ) rv
    )
  ) into result;

  return result;
end;
$$;

comment on function public.get_visitor_stats(integer) is 'Aggregated page-view statistics for administrators.';

-- -----------------------------------------------------------------------------
-- admin_clear_page_views()
-- Lets an administrator wipe collected analytics from the dashboard.
-- -----------------------------------------------------------------------------
create or replace function public.admin_clear_page_views()
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_count bigint;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  delete from public.page_views where id is not null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

comment on function public.admin_clear_page_views() is 'Deletes all stored page views. Administrators only.';

revoke all on function public.track_page_view(text, text, text, text) from public;
grant execute on function public.track_page_view(text, text, text, text) to anon, authenticated, service_role;

revoke all on function public.get_visitor_stats(integer) from public, anon;
grant execute on function public.get_visitor_stats(integer) to authenticated, service_role;

revoke all on function public.admin_clear_page_views() from public, anon;
grant execute on function public.admin_clear_page_views() to authenticated, service_role;
