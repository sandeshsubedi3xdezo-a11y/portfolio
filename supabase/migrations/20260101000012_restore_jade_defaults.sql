-- Restore jade & cream as the first-run accent default after returning the
-- public design to the jade palette. Custom administrator accents remain.
alter table public.site_settings
  alter column primary_color set default '#0f6b57';

update public.site_settings
set primary_color = '#0f6b57'
where primary_color = '#b4432f';
