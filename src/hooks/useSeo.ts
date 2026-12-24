import { useEffect } from 'react'
import { env } from '@/lib/env'
import { absoluteUrl } from '@/lib/utils'

export interface SeoOptions {
  title: string
  description?: string | null
  image?: string | null
  /** Path on this site, e.g. "/" or "/projects/my-project". */
  path?: string
  type?: 'website' | 'article' | 'profile'
  /** Preview screens, admin pages and error pages should not be indexed. */
  noindex?: boolean
  /** Optional schema.org JSON-LD object. */
  jsonLd?: Record<string, unknown> | null
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string | null | undefined) {
  const value = (content ?? '').trim()
  const existing = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!value) {
    existing?.remove()
    return
  }
  if (existing) {
    existing.setAttribute('content', value)
    return
  }
  const el = document.createElement('meta')
  el.setAttribute(attr, key)
  el.setAttribute('content', value)
  document.head.appendChild(el)
}

function upsertCanonical(href: string | null) {
  const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!href) {
    existing?.remove()
    return
  }
  if (existing) {
    existing.setAttribute('href', href)
    return
  }
  const link = document.createElement('link')
  link.rel = 'canonical'
  link.href = href
  document.head.appendChild(link)
}

function upsertJsonLd(json: string) {
  const id = 'portfolio-jsonld'
  const existing = document.getElementById(id)
  if (!json) {
    existing?.remove()
    return
  }
  const script = (existing as HTMLScriptElement | null) ?? document.createElement('script')
  script.id = id
  script.setAttribute('type', 'application/ld+json')
  script.textContent = json
  if (!existing) document.head.appendChild(script)
}

/**
 * Keeps document title, meta description, Open Graph, Twitter, canonical and
 * JSON-LD tags in sync with the current page. Each page calls this once.
 */
export function useSeo({
  title,
  description,
  image,
  path = '/',
  type = 'website',
  noindex = false,
  jsonLd = null,
}: SeoOptions) {
  const desc = (description ?? '').trim()
  const imageUrl = image && /^https?:\/\//i.test(image) ? image : image ? absoluteUrl(image, env.siteUrl) : ''
  const canonical = noindex ? '' : absoluteUrl(path, env.siteUrl)
  const json = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    document.title = title
    upsertMeta('name', 'description', desc)
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
    upsertMeta('property', 'og:site_name', title.includes('·') ? title.split('·').pop()?.trim() : title)
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:description', desc)
    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:url', canonical)
    upsertMeta('property', 'og:image', imageUrl)
    upsertMeta('name', 'twitter:card', imageUrl ? 'summary_large_image' : 'summary')
    upsertMeta('name', 'twitter:title', title)
    upsertMeta('name', 'twitter:description', desc)
    upsertMeta('name', 'twitter:image', imageUrl)
    upsertCanonical(canonical || null)
    upsertJsonLd(json)
  }, [title, desc, imageUrl, canonical, type, noindex, json])
}
