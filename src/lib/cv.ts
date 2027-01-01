import type { jsPDF } from 'jspdf'
import { DEFAULT_BRAND_COLOR } from '@/lib/theme'
import {
  formatDate,
  formatDateRange,
  formatYearRange,
  isValidHexColor,
  slugify,
} from '@/lib/utils'
import type {
  Achievement,
  Certification,
  Education,
  Experience,
  PortfolioData,
  Profile,
  Project,
  Skill,
} from '@/types/portfolio'

type Rgb = [number, number, number]

const PAGE = { width: 210, height: 297 }
const MARGIN = 17
const CONTENT_WIDTH = PAGE.width - MARGIN * 2
const BOTTOM_LIMIT = PAGE.height - 18
const MM_PER_PT = 0.352778

const INK: Rgb = [26, 25, 23]
const BODY: Rgb = [52, 50, 46]
const MUTED: Rgb = [104, 99, 91]
const RULE: Rgb = [218, 212, 202]
const PAPER_ACCENT: Rgb = [180, 67, 47]

/* -------------------------------------------------------------------------- */
/* Text normalization                                                         */
/* -------------------------------------------------------------------------- */

const CHARACTER_MAP: Record<string, string> = {
  '\u00a0': ' ',
  '\u2007': ' ',
  '\u202f': ' ',
  '\u2009': ' ',
  '\u200a': ' ',
  '\u200b': '',
  '\u200c': '',
  '\u200d': '',
  '\ufeff': '',
  '\ufe0f': '',
  '\u2018': "'",
  '\u2019': "'",
  '\u201a': "'",
  '\u201b': "'",
  '\u2032': "'",
  '\u201c': '"',
  '\u201d': '"',
  '\u201e': '"',
  '\u2033': '"',
  '\u2013': '-',
  '\u2014': '-',
  '\u2010': '-',
  '\u2011': '-',
  '\u2212': '-',
  '\u2022': '-',
  '\u2023': '-',
  '\u25cf': '-',
  '\u25aa': '-',
  '\u2026': '...',
  '\u2192': '->',
  '\u2190': '<-',
  '\u2122': 'TM',
  '\u00ae': '(R)',
  '\u00a9': '(c)',
  '\t': ' ',
  '\r': ' ',
  '\n': ' ',
}

/**
 * Convert arbitrary UTF-8 text into characters the built-in PDF fonts
 * (WinAnsi / Latin-1) can render. Common typographic punctuation is mapped to
 * ASCII; scripts outside Latin-1 (for example Devanagari) are dropped instead
 * of turning into broken glyphs.
 */
export function sanitizePdfText(value: string | null | undefined): string {
  const source = value ?? ''
  let out = ''
  for (const char of source) {
    if (Object.prototype.hasOwnProperty.call(CHARACTER_MAP, char)) {
      out += CHARACTER_MAP[char]
      continue
    }
    const code = char.codePointAt(0) ?? 0
    if (code <= 0xff) {
      out += char
    }
  }
  return out.replace(/[ ]{2,}/g, ' ').trim()
}

/** Strip lightweight markdown and collapse whitespace for plain CV copy. */
export function plainCvText(value: string | null | undefined): string {
  return (value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function paragraphs(value: string | null | undefined): string[] {
  const clean = plainCvText(value)
  if (!clean) return []
  return clean
    .split(/\n{2,}/)
    .map((part) => part.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

function lines(value: string | null | undefined): string[] {
  return (value ?? '')
    .replace(/\r\n?/g, '\n')
    .split(/\n+/)
    .map((line) =>
      plainCvText(line)
        .replace(/^[-*+]\s+/, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
}

/* -------------------------------------------------------------------------- */
/* Formatting helpers                                                         */
/* -------------------------------------------------------------------------- */

function hexToRgb(hex: string): Rgb | null {
  if (!isValidHexColor(hex)) return null
  const clean = hex.replace('#', '')
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ]
}

function dateRangeText(start: string, end: string | null | undefined, current = false): string {
  return formatDateRange(start, current ? null : end, 'en-US', current ? 'Present' : '')
}

function compactUrl(value: string): string {
  try {
    const url = new URL(value)
    const path = url.pathname === '/' ? '' : url.pathname.replace(/\/+$/, '')
    return `${url.hostname.replace(/^www\./, '')}${path}`
  } catch {
    return value
  }
}

function sectionEnabled(data: PortfolioData, key: string, preview: boolean): boolean {
  const setting = data.section_settings.find((item) => item.section_key === key)
  if (!setting) return true
  return preview || setting.is_visible
}

export function cvFileName(profile: Pick<Profile, 'full_name'>): string {
  const base = slugify(profile.full_name)
  return `${base || 'portfolio'}-cv.pdf`
}

/* -------------------------------------------------------------------------- */
/* Document builder                                                           */
/* -------------------------------------------------------------------------- */

export interface BuildCvOptions {
  /** Admin preview mode: include drafts and sections hidden from the public. */
  preview?: boolean
}

class CvWriter {
  doc: jsPDF
  accent: Rgb
  y: number

  constructor(doc: jsPDF, accent: Rgb) {
    this.doc = doc
    this.accent = accent
    this.y = MARGIN
  }

  private newPage() {
    this.doc.addPage()
    this.y = MARGIN + 2
  }

  ensure(space: number) {
    if (this.y + space > BOTTOM_LIMIT) this.newPage()
  }

  /** Draw wrapped text block. `y` is the baseline of the first line. */
  write(
    text: string,
    options: {
      font?: 'helvetica' | 'times'
      style?: 'normal' | 'bold' | 'italic' | 'bolditalic'
      size?: number
      color?: Rgb
      x?: number
      width?: number
      align?: 'left' | 'right' | 'center'
      lineFactor?: number
      charSpace?: number
    } = {},
  ) {
    const {
      font = 'helvetica',
      style = 'normal',
      size = 9.4,
      color = BODY,
      x = MARGIN,
      width = CONTENT_WIDTH,
      align = 'left',
      lineFactor = 1.42,
      charSpace = 0,
    } = options
    const clean = sanitizePdfText(text)
    if (!clean) return
    const { doc } = this
    doc.setFont(font, style)
    doc.setFontSize(size)
    doc.setTextColor(color[0], color[1], color[2])
    if (charSpace) doc.setCharSpace(charSpace)
    const raw = doc.splitTextToSize(clean, width)
    const list: string[] = Array.isArray(raw) ? raw : [String(raw)]
    const step = size * MM_PER_PT * lineFactor
    for (const line of list) {
      this.ensure(step)
      doc.text(line, x, this.y, { align })
      this.y += step
    }
    if (charSpace) doc.setCharSpace(0)
  }

  /** First line has left (bold heading) + optional right-aligned meta. */
  entryHeader(left: string, right?: string | null, options: { size?: number; rightColor?: Rgb } = {}) {
    const { size = 11.2, rightColor = MUTED } = options
    const { doc } = this
    const cleanLeft = sanitizePdfText(left)
    const cleanRight = sanitizePdfText(right ?? '')
    const step = size * MM_PER_PT * 1.32
    this.ensure(step + 3)

    let rightWidth = 0
    if (cleanRight) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.2)
      rightWidth = doc.getTextWidth(cleanRight)
      doc.setTextColor(rightColor[0], rightColor[1], rightColor[2])
      doc.text(cleanRight, MARGIN + CONTENT_WIDTH, this.y, { align: 'right' })
      rightWidth = Math.min(rightWidth + 5, CONTENT_WIDTH * 0.45)
    }

    const leftWidth = Math.max(30, CONTENT_WIDTH - rightWidth)
    doc.setFont('times', 'bold')
    doc.setFontSize(size)
    doc.setTextColor(INK[0], INK[1], INK[2])
    const raw = doc.splitTextToSize(cleanLeft, leftWidth)
    const list: string[] = Array.isArray(raw) ? raw : [String(raw)]
    list.forEach((line, index) => {
      if (index > 0) this.ensure(step)
      doc.text(line, MARGIN, this.y)
      this.y += step
    })
  }

  /* ------------------------------ Blocks --------------------------------- */

  sectionTitle(title: string) {
    this.ensure(16)
    this.y += 5.5
    const { doc } = this
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.3)
    doc.setTextColor(this.accent[0], this.accent[1], this.accent[2])
    doc.setCharSpace(1.05)
    doc.text(sanitizePdfText(title.toUpperCase()), MARGIN, this.y)
    doc.setCharSpace(0)
    this.y += 2.4
    doc.setDrawColor(RULE[0], RULE[1], RULE[2])
    doc.setLineWidth(0.25)
    doc.line(MARGIN, this.y, MARGIN + CONTENT_WIDTH, this.y)
    this.y += 5.4
  }

  bullet(text: string) {
    const clean = sanitizePdfText(text)
    if (!clean) return
    const indent = 4.2
    const { doc } = this
    const size = 9.2
    const step = size * MM_PER_PT * 1.4
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(size)
    const raw = doc.splitTextToSize(clean, CONTENT_WIDTH - indent)
    const list: string[] = Array.isArray(raw) ? raw : [String(raw)]
    list.forEach((line, index) => {
      this.ensure(step)
      if (index === 0) {
        doc.setFillColor(this.accent[0], this.accent[1], this.accent[2])
        doc.rect(MARGIN + 0.7, this.y - 1.35, 1, 1, 'F')
      }
      doc.setTextColor(BODY[0], BODY[1], BODY[2])
      doc.text(line, MARGIN + indent, this.y)
      this.y += step
    })
  }

  labeled(label: string, value: string, options: { size?: number; labelSize?: number; gapAfter?: number } = {}) {
    const { size = 9.3, labelSize = 8.6 } = options
    const cleanLabel = sanitizePdfText(label)
    const cleanValue = sanitizePdfText(value)
    if (!cleanLabel && !cleanValue) return
    const { doc } = this
    const step = size * MM_PER_PT * 1.42
    if (!cleanValue) {
      this.write(cleanLabel, { font: 'helvetica', style: 'bold', size: labelSize, color: INK })
      return
    }
    if (!cleanLabel) {
      this.write(cleanValue, { size })
      return
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(labelSize)
    const labelText = `${cleanLabel}: `
    const labelWidth = doc.getTextWidth(labelText)
    if (labelWidth > CONTENT_WIDTH * 0.36) {
      this.write(`${cleanLabel}:`, { style: 'bold', size: labelSize, color: INK })
      this.write(cleanValue, { size })
      return
    }
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(size)
    const raw = doc.splitTextToSize(cleanValue, CONTENT_WIDTH - labelWidth)
    const list: string[] = Array.isArray(raw) ? raw : [String(raw)]
    list.forEach((line, index) => {
      this.ensure(step)
      if (index === 0) {
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(labelSize)
        doc.setTextColor(INK[0], INK[1], INK[2])
        doc.text(labelText, MARGIN, this.y)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(size)
      }
      doc.setTextColor(BODY[0], BODY[1], BODY[2])
      doc.text(line, index === 0 ? MARGIN + labelWidth : MARGIN, this.y)
      this.y += step
    })
  }
}

function drawFooter(doc: jsPDF, name: string) {
  const total = doc.getNumberOfPages()
  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page)
    doc.setDrawColor(RULE[0], RULE[1], RULE[2])
    doc.setLineWidth(0.2)
    doc.line(MARGIN, PAGE.height - 14, MARGIN + CONTENT_WIDTH, PAGE.height - 14)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.4)
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2])
    doc.text(sanitizePdfText(`${name} - Curriculum Vitae`), MARGIN, PAGE.height - 9.5)
    doc.text(`Page ${page} of ${total}`, MARGIN + CONTENT_WIDTH, PAGE.height - 9.5, { align: 'right' })
  }
}

function drawHeader(writer: CvWriter, data: PortfolioData, preview: boolean) {
  const { doc } = writer
  const profile = data.profile!
  const settings = data.settings
  let y = MARGIN + 8

  // Name
  doc.setFont('times', 'bold')
  doc.setFontSize(27)
  doc.setTextColor(INK[0], INK[1], INK[2])
  doc.text(sanitizePdfText(profile.full_name), MARGIN, y)
  y += 8.4

  // Professional title
  if (profile.professional_title.trim()) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.2)
    doc.setTextColor(writer.accent[0], writer.accent[1], writer.accent[2])
    doc.setCharSpace(0.8)
    doc.text(sanitizePdfText(profile.professional_title.toUpperCase()), MARGIN, y)
    doc.setCharSpace(0)
    y += 6.4
  }

  // Contact line(s)
  const contact: string[] = []
  const email = settings?.contact_email?.trim()
  const phone = settings?.contact_phone?.trim()
  const location = profile.location?.trim() || settings?.location?.trim()
  if (email) contact.push(email)
  if (phone) contact.push(phone)
  if (location) contact.push(location)
  for (const social of (data.social_links ?? []).filter((item) => preview || item.is_visible).slice(0, 4)) {
    if (!social.url?.trim()) continue
    const label = social.label?.trim() || social.platform?.trim()
    const url = compactUrl(social.url.trim())
    contact.push(label ? `${label}: ${url}` : url)
  }
  if (contact.length > 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.6)
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2])
    const raw = doc.splitTextToSize(sanitizePdfText(contact.join('  ·  ')), CONTENT_WIDTH)
    const list: string[] = Array.isArray(raw) ? raw : [String(raw)]
    const step = 8.6 * MM_PER_PT * 1.5
    for (const line of list) {
      doc.text(line, MARGIN, y)
      y += step
    }
  }

  y += 1.4
  doc.setDrawColor(INK[0], INK[1], INK[2])
  doc.setLineWidth(0.5)
  doc.line(MARGIN, y, MARGIN + 26, y)
  doc.setDrawColor(RULE[0], RULE[1], RULE[2])
  doc.setLineWidth(0.25)
  doc.line(MARGIN + 26, y, MARGIN + CONTENT_WIDTH, y)
  writer.y = y + 1.5
}

function drawExperience(writer: CvWriter, items: Experience[]) {
  writer.sectionTitle('Experience')
  items.forEach((item, index) => {
    if (index > 0) writer.y += 2.6
    writer.entryHeader(
      item.position,
      dateRangeText(item.start_date, item.end_date, item.is_current),
    )
    const meta = [item.company_name, item.employment_type, item.location].map((v) => v?.trim()).filter(Boolean)
    if (meta.length > 0) {
      writer.write(meta.join('  ·  '), { style: 'bold', size: 8.8, color: writer.accent, lineFactor: 1.4 })
    }
    writer.y += 0.8
    for (const paragraph of paragraphs(item.description)) {
      writer.write(paragraph, { size: 9.3 })
      writer.y += 1
    }
    const bullets = (item.responsibilities ?? []).flatMap((entry) => lines(entry))
    for (const bullet of bullets) writer.bullet(bullet)
    if ((item.technologies ?? []).length > 0) {
      writer.y += 0.6
      writer.labeled('Technologies', item.technologies.join(', '), { size: 8.5, labelSize: 8.2 })
    }
    if (index === items.length - 1) return
  })
}

function drawEducation(writer: CvWriter, items: Education[]) {
  writer.sectionTitle('Education')
  items.forEach((item, index) => {
    if (index > 0) writer.y += 2.6
    writer.entryHeader(item.degree, formatYearRange(item.start_date, item.end_date))
    const meta = [item.institution_name, item.field_of_study, item.grade ? `Grade: ${item.grade}` : '']
      .map((v) => v?.trim())
      .filter(Boolean)
    if (meta.length > 0) {
      writer.write(meta.join('  ·  '), { style: 'bold', size: 8.8, color: writer.accent })
    }
    if (item.description?.trim()) {
      writer.y += 0.8
      for (const paragraph of paragraphs(item.description)) {
        writer.write(paragraph, { size: 9.3 })
        writer.y += 1
      }
    }
  })
}

function drawCertifications(writer: CvWriter, items: Certification[]) {
  writer.sectionTitle('Certifications')
  items.forEach((item, index) => {
    if (index > 0) writer.y += 2.2
    const issued = item.issue_date ? formatDate(item.issue_date, 'en-US', { year: 'numeric', month: 'short' }) : ''
    writer.entryHeader(item.title, issued)
    const meta = [
      item.issuing_organization,
      item.credential_id ? `ID: ${item.credential_id}` : '',
      item.credential_url ? compactUrl(item.credential_url) : '',
    ]
      .map((v) => v?.trim())
      .filter(Boolean)
    if (meta.length > 0) {
      writer.write(meta.join('  ·  '), { style: 'bold', size: 8.5, color: writer.accent, lineFactor: 1.4 })
    }
    if (item.description?.trim()) {
      writer.y += 0.6
      for (const paragraph of paragraphs(item.description)) {
        writer.write(paragraph, { size: 9.1 })
      }
    }
  })
}

function drawSkills(writer: CvWriter, data: PortfolioData, preview: boolean) {
  const visibleSkills = (data.skills ?? []).filter((skill) => preview || skill.is_visible)
  if (visibleSkills.length === 0) return
  const categories = (data.skill_categories ?? [])
    .filter((category) => preview || category.is_visible)
    .sort((a, b) => a.display_order - b.display_order)
  const byCategory = new Map<string, Skill[]>()
  const uncategorized: Skill[] = []
  const categoryIds = new Set(categories.map((category) => category.id))
  for (const skill of [...visibleSkills].sort((a, b) => a.display_order - b.display_order)) {
    if (skill.category_id && categoryIds.has(skill.category_id)) {
      const list = byCategory.get(skill.category_id) ?? []
      list.push(skill)
      byCategory.set(skill.category_id, list)
    } else {
      uncategorized.push(skill)
    }
  }

  const groups: Array<{ label: string; names: string[] }> = []
  for (const category of categories) {
    const list = byCategory.get(category.id)
    if (list && list.length > 0) groups.push({ label: category.name, names: list.map((s) => s.name) })
  }
  if (uncategorized.length > 0) {
    groups.push({ label: groups.length > 0 ? 'Other skills' : 'Skills', names: uncategorized.map((s) => s.name) })
  }
  if (groups.length === 0) return

  writer.sectionTitle('Skills')
  groups.forEach((group, index) => {
    if (index > 0) writer.y += 0.9
    writer.labeled(group.label, group.names.join(', '), { size: 9.2, labelSize: 8.6 })
  })
}

function drawProjects(writer: CvWriter, items: Project[]) {
  writer.sectionTitle('Selected Projects')
  items.forEach((item, index) => {
    if (index > 0) writer.y += 2.4
    const date = item.completion_date
      ? formatDate(item.completion_date, 'en-US', { year: 'numeric', month: 'short' })
      : ''
    writer.entryHeader(item.title, date)
    const meta = [item.category, item.live_url ? compactUrl(item.live_url) : ''].map((v) => v?.trim()).filter(Boolean)
    if (meta.length > 0) {
      writer.write(meta.join('  ·  '), { style: 'bold', size: 8.5, color: writer.accent })
    }
    for (const paragraph of paragraphs(item.short_description)) {
      writer.y += 0.7
      writer.write(paragraph, { size: 9.2 })
    }
    if ((item.technologies ?? []).length > 0) {
      writer.y += 0.5
      writer.labeled('Stack', item.technologies.join(', '), { size: 8.4, labelSize: 8.1 })
    }
  })
}

function drawAchievements(writer: CvWriter, items: Achievement[]) {
  writer.sectionTitle('Achievements')
  items.forEach((item, index) => {
    if (index > 0) writer.y += 2.2
    const date = item.date ? formatDate(item.date, 'en-US', { year: 'numeric', month: 'short' }) : ''
    writer.entryHeader(item.title, date)
    const category = item.category ? item.category.charAt(0).toUpperCase() + item.category.slice(1) : ''
    const meta = [category, item.organization].map((v) => v?.trim()).filter(Boolean)
    if (meta.length > 0) {
      writer.write(meta.join('  ·  '), { style: 'bold', size: 8.5, color: writer.accent })
    }
    for (const paragraph of paragraphs(item.description)) {
      writer.y += 0.6
      writer.write(paragraph, { size: 9.1 })
    }
  })
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Build the CV PDF document from live portfolio data. Sections are filtered to
 * published / visible rows and to sections enabled in the dashboard, so the
 * download always matches what the public site currently shows.
 */
export async function buildCvDocument(
  data: PortfolioData,
  options: BuildCvOptions = {},
): Promise<jsPDF> {
  const profile = data.profile
  if (!profile) throw new Error('A profile is required to generate a CV.')
  const preview = Boolean(options.preview)
  const { jsPDF: JsPdf } = await import('jspdf')
  const doc = new JsPdf({ unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({
    title: `${profile.full_name} - Curriculum Vitae`,
    author: profile.full_name,
    subject: profile.professional_title,
    creator: 'Portfolio CV generator',
  })

  const accent =
    hexToRgb(data.settings?.primary_color ?? '') ?? hexToRgb(DEFAULT_BRAND_COLOR) ?? PAPER_ACCENT
  const writer = new CvWriter(doc, accent)

  drawHeader(writer, data, preview)

  // Summary (fall back to the About bio when the hero intro is empty)
  const summary = paragraphs(profile.short_intro || data.about?.bio)
  if (summary.length > 0) {
    writer.sectionTitle('Profile')
    summary.forEach((paragraph, index) => {
      if (index > 0) writer.y += 1.4
      writer.write(paragraph, { size: 9.6, lineFactor: 1.5 })
    })
  }

  // Experience
  if (sectionEnabled(data, 'experience', preview)) {
    const items = (data.experiences ?? [])
      .filter((item) => preview || item.is_published)
      .sort((a, b) => a.display_order - b.display_order)
    if (items.length > 0) drawExperience(writer, items)
  }

  // Education
  if (sectionEnabled(data, 'education', preview)) {
    const items = (data.education ?? [])
      .filter((item) => preview || item.is_published)
      .sort((a, b) => a.display_order - b.display_order)
    if (items.length > 0) drawEducation(writer, items)
  }

  // Certifications
  if (sectionEnabled(data, 'certifications', preview)) {
    const items = (data.certifications ?? [])
      .filter((item) => preview || item.is_published)
      .sort(
        (a, b) =>
          Number(b.is_featured) - Number(a.is_featured) || a.display_order - b.display_order,
      )
    if (items.length > 0) drawCertifications(writer, items)
  }

  // Skills
  if (sectionEnabled(data, 'skills', preview)) {
    drawSkills(writer, data, preview)
  }

  // Projects
  if (sectionEnabled(data, 'projects', preview)) {
    const items = (data.projects ?? [])
      .filter((item) => preview || item.is_published)
      .sort(
        (a, b) =>
          Number(b.is_featured) - Number(a.is_featured) || a.display_order - b.display_order,
      )
    if (items.length > 0) drawProjects(writer, items)
  }

  // Achievements
  if (sectionEnabled(data, 'achievements', preview)) {
    const items = (data.achievements ?? [])
      .filter((item) => preview || item.is_published)
      .sort((a, b) => a.display_order - b.display_order)
    if (items.length > 0) drawAchievements(writer, items)
  }

  drawFooter(doc, profile.full_name)
  return doc
}

/** Generate and download the CV in the browser. */
export async function downloadCv(data: PortfolioData, options: BuildCvOptions = {}): Promise<void> {
  if (!data.profile) throw new Error('A profile is required to generate a CV.')
  const doc = await buildCvDocument(data, options)
  doc.save(cvFileName(data.profile))
}
