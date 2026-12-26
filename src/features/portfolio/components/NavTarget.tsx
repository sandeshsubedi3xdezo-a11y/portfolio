import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { previewHref } from '../sections'

interface NavTargetProps {
  href: string
  /** When true, internal section routes are prefixed with `/admin/preview`. */
  preview?: boolean
  /** Highlights the link for the current route and sets aria-current. */
  active?: boolean
  className?: string
  activeClassName?: string
  children: ReactNode
  onClick?: () => void
  'aria-label'?: string
}

/**
 * Renders a navigation target safely: external links open in a new tab,
 * internal paths use the router (mapped into preview mode when needed), and
 * anything else (for example a javascript: URL) renders inert.
 */
export function NavTarget({
  href,
  preview = false,
  active = false,
  className,
  activeClassName,
  children,
  onClick,
  'aria-label': ariaLabel,
}: NavTargetProps) {
  const target = href.trim()

  if (/^https?:\/\//i.test(target)) {
    return (
      <a href={target} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick} aria-label={ariaLabel}>
        {children}
      </a>
    )
  }

  if (target.startsWith('#')) {
    return (
      <a href={target} className={className} onClick={onClick} aria-label={ariaLabel}>
        {children}
      </a>
    )
  }

  if (target.startsWith('/') && !target.startsWith('//')) {
    const to = preview ? previewHref(target) : target
    return (
      <Link
        to={to}
        className={cn(className, active && activeClassName)}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-current={active ? 'page' : undefined}
      >
        {children}
      </Link>
    )
  }

  // Only mailto and tel fall through to a plain anchor; anything else (for
  // example a javascript: URL inserted directly in the database) renders inert.
  if (/^(mailto|tel):/i.test(target)) {
    return (
      <a href={target} className={className} onClick={onClick} aria-label={ariaLabel}>
        {children}
      </a>
    )
  }

  return (
    <span className={className} aria-label={ariaLabel}>
      {children}
    </span>
  )
}
