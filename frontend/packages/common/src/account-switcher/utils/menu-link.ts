import { createElement } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { AccountLink } from '../types'

interface MenuLinkInput {
  key: string
  label: string
  icon: LucideIcon
  /** Where it opens. */
  to: string
  /** Whether the person is already there. */
  isCurrent: boolean
  navigate: (to: string) => void
}

/** One row of the account menu that opens a page. */
export function menuLink({ key, label, icon, to, isCurrent, navigate }: MenuLinkInput): AccountLink {
  return {
    key,
    label,
    icon: createElement(icon, { size: 15, 'aria-hidden': true }),
    onClick: () => navigate(to),
    isCurrent,
  }
}
