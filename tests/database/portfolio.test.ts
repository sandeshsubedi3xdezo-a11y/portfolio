import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { createTestDb, type TestDb } from '../helpers/pglite'

let t: TestDb
const adminId = randomUUID()
const visitorId = randomUUID()

beforeAll(async () => {
  t = await createTestDb()
  await t.q(`insert into auth.users (id, email) values ($1, 'admin@example.com'), ($2, 'visitor@example.com')`, [adminId, visitorId])
  await t.q(`insert into public.admin_users (user_id, display_name) values ($1, 'Owner')`, [adminId])
})

afterAll(async () => {
  await t?.close()
})

describe('database schema', () => {
  it('creates every required table and seeds structural defaults', async () => {
    const tables = await t.q<{ table_name: string }>(
      `select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
    )
    const names = tables.map((row) => row.table_name)
    for (const expected of [
      'profiles', 'site_settings', 'about', 'skills', 'skill_categories', 'experiences', 'education',
      'certifications', 'projects', 'project_images', 'gallery_images', 'gallery_categories',
      'achievements', 'social_links', 'contact_messages', 'navigation_items', 'section_settings',
      'media', 'resumes', 'admin_users', 'about_stats',
    ]) {
      expect(names).toContain(expected)
    }

    const sections = await t.q(`select count(*)::int as n from public.section_settings`)
    expect(sections[0].n).toBe(10)
    const buckets = await t.q<{ id: string }>(`select id from storage.buckets order by id`)
    expect(buckets.map((b) => b.id)).toEqual(['certifications', 'gallery', 'organizations', 'profile', 'projects', 'resumes'])

    const settings = await t.q<{ primary_color: string; default_theme: string }>(
      `select primary_color, default_theme from public.site_settings`,
    )
    expect(settings[0]).toEqual({ primary_color: '#0f6b57', default_theme: 'light' })
  })
})

describe('public visibility and RLS', () => {
  it('hides unpublished and hidden content from anonymous visitors', async () => {
    await t.as('postgres')
    await t.q(`update public.profiles set full_name = 'Draft Person', is_published = false`)
    await t.q(`insert into public.projects (title, slug, is_published) values ('Live Project', 'live-project', true), ('Draft Project', 'draft-project', false)`)
    await t.q(`insert into public.skills (name, is_visible) values ('Visible Skill', true), ('Hidden Skill', false)`)

    await t.as('anon')
    const projects = await t.q<{ slug: string }>(`select slug from public.projects`)
    expect(projects.map((p) => p.slug)).toEqual(['live-project'])
    const skills = await t.q<{ name: string }>(`select name from public.skills`)
    expect(skills.map((s) => s.name)).toEqual(['Visible Skill'])
    const profiles = await t.q(`select * from public.profiles`)
    expect(profiles).toHaveLength(0)
  })

  it('rejects writes from anonymous and non-admin authenticated users', async () => {
    await t.as('anon')
    await t.fails(`insert into public.projects (title, slug) values ('Hacked', 'hacked')`)

    await t.as('authenticated', visitorId)
    // RLS silently filters the UPDATE to zero rows, then we verify nothing changed.
    await t.q(`update public.profiles set full_name = 'Hacked', is_published = true`)
    await t.fails(`insert into public.projects (title, slug) values ('Visitor Project', 'visitor-project')`)
    await t.q(`delete from public.projects where slug = 'live-project'`)
    const profile = await t.q<{ full_name: string }>(`select full_name from public.profiles where is_published = true`)
    expect(profile).toHaveLength(0)
    await t.as('postgres')
    const stored = await t.q<{ full_name: string }>(`select full_name from public.profiles`)
    expect(stored[0].full_name).toBe('Draft Person')
    const live = await t.q(`select id from public.projects where slug = 'live-project'`)
    expect(live).toHaveLength(1)
  })

  it('lets administrators manage draft content', async () => {
    await t.as('authenticated', adminId)
    await t.q(`insert into public.projects (title, slug, is_published) values ('Admin Draft', 'admin-draft', false)`)
    const rows = await t.q<{ slug: string }>(`select slug from public.projects order by slug`)
    expect(rows.map((r) => r.slug)).toEqual(['admin-draft', 'draft-project', 'live-project'])
  })

  it('never exposes contact messages or the admin allow-list to visitors', async () => {
    await t.as('postgres')
    await t.q(`insert into public.contact_messages (name, email, subject, message) values ('Guest User', 'guest@example.com', 'Hello there', 'This is a valid test message.')`)

    await t.as('anon')
    await t.fails(`select * from public.contact_messages`)
    await t.fails(`select * from public.admin_users`)

    await t.as('authenticated', visitorId)
    const messages = await t.q(`select * from public.contact_messages`)
    expect(messages).toHaveLength(0)
    const admins = await t.fails(`select * from public.admin_users`)
    expect(admins.length).toBeGreaterThan(0)
  })
})

describe('RPC functions', () => {
  it('returns only public rows from get_portfolio and allows admin previews', async () => {
    await t.as('anon')
    const pub = await t.q<{ get_portfolio: any }>(`select public.get_portfolio() as get_portfolio`)
    const payload = pub[0].get_portfolio
    expect(payload.profile).toBeNull()
    expect(payload.projects.map((p: any) => p.slug)).toEqual(['live-project'])
    expect(payload.skills.map((s: any) => s.name)).toEqual(['Visible Skill'])

    const denied = await t.fails(`select public.get_portfolio(true)`)
    expect(denied).toContain('Administrator access required')

    await t.as('authenticated', adminId)
    const previewRes = await t.q<{ get_portfolio: any }>(`select public.get_portfolio(true) as get_portfolio`)
    const preview = previewRes[0].get_portfolio
    expect(preview.profile.full_name).toBe('Draft Person')
    expect(preview.projects.map((p: any) => p.slug)).toContain('draft-project')
    expect(preview.projects.map((p: any) => p.slug)).toContain('admin-draft')
  })

  it('returns one project with images and hides drafts from the public', async () => {
    await t.as('postgres')
    const live = await t.q<{ id: string }>(`select id from public.projects where slug = 'live-project'`)
    await t.q(`insert into public.project_images (project_id, image_url, caption, display_order) values ($1, 'https://example.com/a.jpg', 'Cover', 10)`, [live[0].id])

    await t.as('anon')
    const ok = await t.q<{ p: any }>(`select public.get_project('live-project') as p`)
    expect(ok[0].p.images).toHaveLength(1)
    const draft = await t.q<{ p: any }>(`select public.get_project('draft-project') as p`)
    expect(draft[0].p).toBeNull()
  })

  it('validates contact submissions and enforces a per-email rate limit', async () => {
    await t.as('anon')
    const badEmail = await t.fails(`select public.submit_contact_message('Jane', 'not-an-email', 'Hello', 'A sufficiently long message.')`)
    expect(badEmail).toContain('valid email')

    const shortMsg = await t.fails(`select public.submit_contact_message('Jane', 'jane@example.com', 'Hi', 'short')`)
    expect(shortMsg).toContain('between 10 and 5000')

    for (let i = 0; i < 3; i += 1) {
      const res = await t.q<{ id: string }>(`select public.submit_contact_message('Jane Doe', 'jane@example.com', 'Project enquiry', 'I would love to work with you on a project.') as id`)
      expect(res[0].id).toMatch(/[0-9a-f-]{36}/)
    }

    const limited = await t.fails(`select public.submit_contact_message('Jane Doe', 'JANE@example.com', 'Another', 'This message should be rate limited.')`)
    expect(limited).toContain('Too many messages')

    // Direct inserts are not permitted.
    await t.fails(`insert into public.contact_messages (name, email, subject, message) values ('Spammer', 'spam@example.com', 'Spam', 'Direct insert attempt should fail.')`)
  })

  it('reorders only allow-listed tables and only for admins', async () => {
    await t.as('postgres')
    const rows = await t.q<{ id: string }>(`select id from public.section_settings order by display_order`)
    const reversed = rows.map((r) => r.id).reverse()

    await t.as('anon')
    await t.fails(`select public.admin_reorder('section_settings', $1::uuid[])`, [reversed])

    await t.as('authenticated', visitorId)
    await t.fails(`select public.admin_reorder('section_settings', $1::uuid[])`, [reversed])

    await t.as('authenticated', adminId)
    await t.q(`select public.admin_reorder('section_settings', $1::uuid[])`, [reversed])
    const after = await t.q<{ section_key: string }>(`select section_key from public.section_settings order by display_order`)
    expect(after[0].section_key).toBe('contact')
    await t.fails(`select public.admin_reorder('admin_users', $1::uuid[])`, [reversed])
  })

  it('enforces storage write policies for admins only', async () => {
    await t.as('anon')
    await t.fails(`insert into storage.objects (bucket_id, name) values ('gallery', 'public/hack.jpg')`)

    await t.as('authenticated', visitorId)
    await t.fails(`insert into storage.objects (bucket_id, name) values ('gallery', 'visitor/hack.jpg')`)

    await t.as('authenticated', adminId)
    await t.q(`insert into storage.objects (bucket_id, name) values ('gallery', 'items/ok.jpg')`)
    const created = await t.q(`select * from storage.objects where name = 'items/ok.jpg'`)
    expect(created).toHaveLength(1)
    await t.q(`delete from storage.objects where name = 'items/ok.jpg'`)
  })

  it('reports media usage to admins only', async () => {
    await t.as('postgres')
    await t.q(`insert into public.media (bucket, path, url, file_name) values ('gallery', 'items/a.jpg', 'https://example.com/storage/a.jpg', 'a.jpg')`)
    await t.q(`insert into public.gallery_images (image_url) values ('https://example.com/storage/a.jpg')`)

    await t.as('anon')
    await t.fails(`select * from public.get_media_usage()`)

    await t.as('authenticated', adminId)
    const usage = await t.q<{ usage_count: number }>(`select usage_count from public.get_media_usage()`)
    expect(Number(usage[0].usage_count)).toBe(1)
  })

  it('allows only one active resume at a time', async () => {
    await t.as('postgres')
    await t.q(`insert into public.resumes (file_name, file_path, is_active) values ('cv.pdf', 'files/cv.pdf', true)`)
    await t.fails(`insert into public.resumes (file_name, file_path, is_active) values ('cv2.pdf', 'files/cv2.pdf', true)`)
  })

  it('activates a new resume atomically for administrators only', async () => {
    await t.as('postgres')
    const inserted = await t.q<{ id: string }>(
      `insert into public.resumes (file_name, file_path) values ('cv2.pdf', 'files/cv2.pdf') returning id`,
    )
    const secondId = inserted[0]!.id

    await t.as('anon')
    await t.fails(`select public.admin_activate_resume($1)`, [secondId])

    await t.as('authenticated', visitorId)
    await t.fails(`select public.admin_activate_resume($1)`, [secondId])

    await t.as('authenticated', adminId)
    await t.q(`select public.admin_activate_resume($1)`, [secondId])

    await t.as('postgres')
    const active = await t.q<{ file_name: string }>(`select file_name from public.resumes where is_active = true`)
    expect(active.map((row) => row.file_name)).toEqual(['cv2.pdf'])

    await t.as('anon')
    const visible = await t.q<{ file_name: string }>(`select file_name from public.resumes`)
    expect(visible.map((row) => row.file_name)).toEqual(['cv2.pdf'])
  })
})
