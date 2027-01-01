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
    <ul className={cn('flex flex-wrap items-center gap-2', className)}>
      {visible.map((link) => (
        <li key={link.id}>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label || link.platform}
            title={link.label || link.platform}
            className={cn(
              'inline-flex items-center justify-center rounded-lg border transition-colors duration-200',
              size === 'sm' ? 'size-9' : 'size-10',
              inverted
                ? 'border-surface-ink-foreground/15 text-surface-ink-foreground/75 hover:border-surface-ink-foreground/40 hover:text-surface-ink-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-foreground/35 hover:text-foreground',
            )}
          >
            <DynamicIcon
              name={link.icon || suggestSocialIcon(link.platform)}
              className={size === 'sm' ? 'size-4' : 'size-[1.05rem]'}
            />
          </a>
        </li>
      ))}
    </ul>
  )
}
