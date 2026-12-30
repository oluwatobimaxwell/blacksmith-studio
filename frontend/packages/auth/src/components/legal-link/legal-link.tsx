import { type ReactNode } from 'react'
import { Link } from '@ui-kit/atoms'

interface LegalLinkProps {
  href: string
  children: ReactNode
  /** Underlined, for a link inside a sentence rather than in a row of links. */
  isInline?: boolean
}

/** The terms, privacy and support pages, which live on the marketing site: quiet, in the page's grey. */
export function LegalLink({ href, children, isInline }: LegalLinkProps) {
  return (
    <Link href={href} isExternal color="ink.muted" textDecoration={isInline ? 'underline' : undefined}>
      {children}
    </Link>
  )
}
