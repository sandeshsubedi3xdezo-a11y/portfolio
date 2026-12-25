import { useMemo, useState } from 'react'
import { Star } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/utils'
import { Reveal } from '@/components/shared/States'
import { Lightbox, type LightboxImage } from '@/components/shared/Lightbox'
import { SectionShell } from './SectionShell'
import type { GalleryCategory, GalleryImage } from '@/types/portfolio'

interface GallerySectionProps {
  images: GalleryImage[]
  categories: GalleryCategory[]
  index: number
  label: string
  preview?: boolean
}

export function GallerySection({ images, categories, index, label, preview = false }: GallerySectionProps) {
  const { t } = useI18n()
  const [filter, setFilter] = useState('all')
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const items = useMemo(
    () =>
      images
        .filter((image) => preview || image.is_visible)
        .sort((a, b) => a.display_order - b.display_order),
    [images, preview],
  )

  const filters = useMemo(() => {
    const present = new Set(items.map((image) => image.category_id).filter(Boolean))
    return [...categories]
      .sort((a, b) => a.display_order - b.display_order)
      .filter((category) => present.has(category.id))
  }, [categories, items])

  const activeFilter = filter === 'all' || filters.some((category) => category.id === filter) ? filter : 'all'
  const filtered = activeFilter === 'all' ? items : items.filter((image) => image.category_id === activeFilter)

  const lightboxImages = useMemo<LightboxImage[]>(
    () =>
      filtered.map((image) => ({
        id: image.id,
        url: image.image_url,
        title: image.title || undefined,
        caption: image.caption || undefined,
      })),
    [filtered],
  )

  if (items.length === 0) return null

  const selectFilter = (next: string) => {
    setFilter(next)
    setLightboxIndex(null)
  }

  return (
    <SectionShell
      id="gallery"
      index={index}
      label={label}
      description={t('section.gallery')}
      className="bg-muted/30"
    >
      {filters.length > 0 ? (
        <Reveal>
          <div className="-mt-2 mb-9 flex flex-wrap gap-x-6 gap-y-1 border-b border-border" role="tablist" aria-label="Gallery filters">
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'all'}
              onClick={() => selectFilter('all')}
              className={cn(
                '-mb-px border-b-2 px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors',
                activeFilter === 'all'
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {t('gallery.all')}
              <span className="ml-1.5 font-mono text-[0.68rem] opacity-60">{items.length}</span>
            </button>
            {filters.map((category) => {
              const count = items.filter((image) => image.category_id === category.id).length
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === category.id}
                  onClick={() => selectFilter(category.id)}
                  className={cn(
                    '-mb-px border-b-2 px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors',
                    activeFilter === category.id
                      ? 'border-primary text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  {category.name}
                  <span className="ml-1.5 font-mono text-[0.68rem] opacity-60">{count}</span>
                </button>
              )
            })}
          </div>
        </Reveal>
      ) : null}

      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
        {filtered.map((image, i) => {
          const alt = image.title || image.caption || 'Gallery photo'
          const hiddenInPreview = preview && !image.is_visible
          const hasCaption = Boolean(image.title || image.caption)
          return (
            <Reveal key={image.id} delay={Math.min(i * 35, 210)} className="mb-4 break-inside-avoid">
              <button
                type="button"
                onClick={() => setLightboxIndex(i)}
                aria-label={`${t('gallery.open')}: ${alt}`}
                className={cn(
                  'group block w-full overflow-hidden border border-border bg-card text-left transition-colors duration-200 hover:border-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                  hiddenInPreview && 'border-dashed opacity-75',
                )}
              >
                <img
                  src={image.image_url}
                  alt={alt}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full object-cover"
                />
                {(hasCaption || hiddenInPreview || image.is_featured) ? (
                  <span className="flex items-start justify-between gap-3 border-t border-border px-3.5 py-3">
                    <span className="min-w-0">
                      {image.title ? (
                        <span className="block truncate font-display text-sm font-bold leading-snug text-foreground">
                          {image.title}
                        </span>
                      ) : null}
                      {image.caption ? (
                        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
                          {image.caption}
                        </span>
                      ) : null}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {hiddenInPreview ? (
                        <span className="border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-warning">
                          Hidden
                        </span>
                      ) : null}
                      {image.is_featured ? (
                        <Star className="size-3.5 fill-primary text-primary" aria-hidden="true" />
                      ) : null}
                    </span>
                  </span>
                ) : null}
              </button>
            </Reveal>
          )
        })}
      </div>

      <Lightbox
        images={lightboxImages}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </SectionShell>
  )
}
