import { DynamicIcon, suggestSocialIcon } from '@/lib/icons'
import { cn, isSafeHttpUrl } from '@/lib/utils'
import type { SocialLink } from '@/types/portfolio'

interface SocialLinksProps {
  links: SocialLink[]
  className?: string
  inverted?: boolean
  size?: 'sm' | 'md'
}

export function SocialLinks({ links, className, inverted = false, size = 'md' }: SocialLinksProps) {
  const visible = links.filter((link) => link.is_visible && isSafeHttpUrl(link.url))
  if (visible.length === 0) return null

  return (
    <ul className={cn('flex flex-wrap items-center gap-2.5', className)}>
      {visible.map((link) => (
        <li key={link.id}>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label || link.platform}
            title={link.label || link.platform}
            className={cn(
              'group inline-flex items-center justify-center rounded-full border transition-all duration-200 hover:-translate-y-0.5',
              size === 'sm' ? 'size-9' : 'size-10',
              inverted
                ? 'border-white/15 bg-white/[0.04] text-white/80 hover:border-white/35 hover:bg-white/10 hover:text-white'
                : 'border-border bg-card/60 text-muted-foreground backdrop-blur hover:border-primary/45 hover:bg-primary/10 hover:text-primary-ink',
            )}
          >
            <DynamicIcon
              name={link.icon || suggestSocialIcon(link.platform)}
              fallback={suggestSocialIcon(link.platform) === link.platform ? undefined : undefined}
              className={size === 'sm' ? 'size-4' : 'size-[1.1rem]'}
            />
          </a>
        </li>
      ))}
    </ul>
  )
}
