-- Jade & cream defaults: warm cream canvas, forest ink and a jade accent,
-- with light as the first-visit default theme.
-- Apply after 08_classic_defaults.sql, then run:
--   supabase db push   (or psql -f on this file)

alter table public.site_settings
  alter column primary_color set default '#0f6b57',
  alter column default_theme set default 'light';

-- Move existing installs off the previous template palettes (the original
-- forest template '#1f6b57' and the classic editorial default '#7a2e2a').
-- Administrators who chose a different custom accent keep their color.
update public.site_settings
set primary_color = '#0f6b57'
where primary_color in ('#1f6b57', '#7a2e2a');
