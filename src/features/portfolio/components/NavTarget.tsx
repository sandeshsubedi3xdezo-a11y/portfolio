import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface NavTargetProps {
  href: string
  /** True when the current page is the single-page home with #section anchors. */
  onHome?: boolean
  className?: string
  children: ReactNode
  onClick?: () => void
  'aria-label'?: string
}

/**
 * Renders a navigation target safely: in-page anchors stay native on the home
 * page, external links open in a new tab, and internal paths use the router.
 */
export function NavTarget({ href, onHome = false, className, children, onClick, 'aria-label': ariaLabel }: NavTargetProps) {
  const target = href.trim()

  if (/^https?:\/\//i.test(target)) {
    return (
      <a href={target} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick} aria-label={ariaLabel}>
        {children}
      </a>
    )
  }

  if (target.startsWith('#')) {
    if (onHome) {
      return (
        <a href={target} className={className} onClick={onClick} aria-label={ariaLabel}>
          {children}
        </a>
      )
    }
    return (
      <Link to={`/${target}`} className={className} onClick={onClick} aria-label={ariaLabel}>
        {children}
      </Link>
    )
  }

  if (target.startsWith('/') && !target.startsWith('//')) {
    return (
      <Link to={target} className={className} onClick={onClick} aria-label={ariaLabel}>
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
