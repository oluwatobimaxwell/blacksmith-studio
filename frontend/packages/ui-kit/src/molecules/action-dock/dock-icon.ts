import { createElement } from 'react'
import type { LucideIcon } from 'lucide-react'

/** A floating-bar glyph at the bar's size, hidden from screen readers (the button names it). */
export function dockIcon(glyph: LucideIcon) {
  return createElement(glyph, { size: 16, 'aria-hidden': true })
}
