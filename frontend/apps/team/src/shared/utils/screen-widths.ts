import { createElement, type ReactElement } from 'react'
import { Monitor, Smartphone, Tablet, type LucideIcon } from 'lucide-react'
import { dockIcon } from '@blacksmith/ui-kit'

export type ScreenWidth = 'desktop' | 'tablet' | 'phone'

interface ScreenWidthEntry {
  value: ScreenWidth
  label: string
  icon: LucideIcon
  /** The frame's width; the whole page for desktop. */
  px: number | null
}

/** The widths a page is shown at, in design review and a Page artifact: the room there is, a tablet held upright, and a phone. */
const SCREEN_WIDTHS: readonly ScreenWidthEntry[] = [
  { value: 'desktop', label: 'Desktop', icon: Monitor, px: null },
  { value: 'tablet', label: 'Tablet', icon: Tablet, px: 768 },
  { value: 'phone', label: 'Phone', icon: Smartphone, px: 390 },
]

export function screenWidthPx(width: ScreenWidth): number | null {
  return SCREEN_WIDTHS.find((entry) => entry.value === width)?.px ?? null
}

/** The widths as icon-only segments, named for screen readers and on hover. */
export const SCREEN_WIDTH_OPTIONS = SCREEN_WIDTHS.map(({ value, label, icon }) => ({
  value,
  label: '',
  icon: glyph(icon),
  ariaLabel: label,
  tooltip: label,
}))

/** The widths as a floating-bar choice: one button for the width shown, the rest behind it. */
export const SCREEN_WIDTH_CHOICES = SCREEN_WIDTHS.map(({ value, label, icon }) => ({
  value,
  label,
  icon: dockIcon(icon),
}))

export function screenWidthLabel(width: string): string | undefined {
  return SCREEN_WIDTHS.find((entry) => entry.value === width)?.label
}

/** The width's icon, for where a note was seen. */
export function screenWidthIcon(width: string): ReactElement | undefined {
  const icon = SCREEN_WIDTHS.find((entry) => entry.value === width)?.icon
  return icon && glyph(icon)
}

function glyph(icon: LucideIcon): ReactElement {
  return createElement(icon, { size: 14, 'aria-hidden': true })
}
