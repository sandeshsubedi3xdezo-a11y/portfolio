-- =============================================================================
-- 03 · Default rows
-- Structural defaults only. Portrait, bio, projects etc. are intentionally empty
-- until the administrator adds real content in the dashboard.
-- =============================================================================

insert into public.site_settings (singleton)
values (true)
on conflict (singleton) do nothing;

insert into public.profiles (singleton)
values (true)
on conflict (singleton) do nothing;

insert into public.about (singleton)
values (true)
on conflict (singleton) do nothing;

insert into public.section_settings (section_key, label, is_visible, display_order)
values
  ('about',          'About',            true, 10),
  ('skills',         'Skills & Expertise', true, 20),
  ('experience',     'Experience',       true, 30),
  ('projects',       'Selected Work',    true, 40),
  ('education',      'Education',        true, 50),
  ('certifications', 'Certifications',   true, 60),
  ('achievements',   'Achievements',     true, 70),
  ('gallery',        'Gallery',          true, 80),
  ('resume',         'Resume',           true, 90),
  ('contact',        'Contact',          true, 100)
on conflict (section_key) do nothing;

insert into public.navigation_items (label, href, display_order, is_visible)
select v.label, v.href, v.display_order, true
from (
  values
    ('Home',       '#home',       10),
    ('About',      '#about',      20),
    ('Work',       '#projects',   30),
    ('Experience', '#experience', 40),
    ('Contact',    '#contact',    50)
) as v(label, href, display_order)
where not exists (select 1 from public.navigation_items);

insert into public.skill_categories (name, slug, description, display_order, is_visible)
select v.name, v.slug, v.description, v.display_order, true
from (
  values
    ('Languages',             'languages',     'Programming and markup languages I work with.', 10),
    ('Frameworks & Libraries','frameworks',    'Libraries and frameworks used to ship products.', 20),
    ('Databases',             'databases',     'Data stores, query engines and caching layers.', 30),
    ('Tools & Technologies',  'tools',         'Platforms, tooling and delivery workflows.', 40),
    ('Soft Skills',           'soft-skills',   'How I collaborate, communicate and lead.', 50)
) as v(name, slug, description, display_order)
where not exists (select 1 from public.skill_categories);
