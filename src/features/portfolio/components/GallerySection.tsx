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
      className="bg-muted/25"
    >
      {filters.length > 0 ? (
        <Reveal>
          <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Gallery filters">
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'all'}
              onClick={() => selectFilter('all')}
              className={cn(
                'rounded-full border px-4 py-2 text-sm font-semibold transition-all',
                activeFilter === 'all'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card/60 text-muted-foreground hover:border-primary/35 hover:text-foreground',
              )}
            >
              {t('gallery.all')}
              <span className="ml-2 font-mono text-[0.68rem] opacity-70">{items.length}</span>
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
                    'rounded-full border px-4 py-2 text-sm font-semibold transition-all',
                    activeFilter === category.id
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card/60 text-muted-foreground hover:border-primary/35 hover:text-foreground',
                  )}
                >
                  {category.name}
                  <span className="ml-2 font-mono text-[0.68rem] opacity-70">{count}</span>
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
          return (
            <Reveal key={image.id} delay={Math.min(i * 35, 210)} className="mb-4 break-inside-avoid">
              <button
                type="button"
                onClick={() => setLightboxIndex(i)}
                aria-label={`${t('gallery.open')}: ${alt}`}
                className={cn(
                  'group relative block w-full overflow-hidden rounded-2xl border border-border bg-muted text-left shadow-soft transition-all duration-300 hover:border-primary/35 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                  hiddenInPreview && 'border-dashed opacity-70',
                )}
              >
                <img
                  src={image.image_url}
                  alt={alt}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                />

                <span className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  {hiddenInPreview ? (
                    <span className="rounded-full border border-warning/40 bg-black/50 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-warning backdrop-blur">
                      Hidden
                    </span>
                  ) : null}
                  {image.is_featured ? (
                    <span className="inline-flex size-7 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur">
                      <Star className="size-3.5 fill-[#f0b35c] text-[#f0b35c]" aria-hidden="true" />
                    </span>
                  ) : null}
                </span>

                {image.title || image.caption ? (
                  <span className="absolute inset-x-0 bottom-0 block p-4 opacity-100 transition-all duration-300 sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
                    {image.title ? (
                      <span className="block font-display text-lg font-semibold leading-tight text-white drop-shadow">
                        {image.title}
                      </span>
                    ) : null}
                    {image.caption ? (
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-white/75">
                        {image.caption}
                      </span>
                    ) : null}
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
