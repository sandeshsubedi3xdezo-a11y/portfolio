-- Classic editorial defaults: warm paper, ink text and an oxblood accent.
-- Apply after the original schema + seed migrations, then run:
--   supabase db push   (or psql -f on this file)

alter table public.site_settings
  alter column primary_color set default '#7a2e2a',
  alter column default_theme set default 'light';

-- Move existing installs from the old template palette onto the classic one.
update public.site_settings
set primary_color = '#7a2e2a',
    default_theme = 'light'
where primary_color = '#1f6b57'
  and default_theme = 'dark';
