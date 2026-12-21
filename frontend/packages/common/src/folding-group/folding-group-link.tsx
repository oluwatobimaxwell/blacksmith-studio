import type { ElementType, ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Link } from '@blacksmith/ui-kit'

interface Props {
  to: string
  /** What the link is drawn with, for a place whose links do more than the router's. */
  linkAs?: ElementType
  children: ReactNode
}

/** At a folding group's heading end: the way to all of what it lists, in grey. */
export function FoldingGroupLink({ to, linkAs = RouterLink, children }: Props) {
  return (
    <Link as={linkAs} to={to} fontSize="13px" color="ink.muted" _hover={{ color: 'ink', textDecoration: 'none' }}>
      {children}
    </Link>
  )
}
