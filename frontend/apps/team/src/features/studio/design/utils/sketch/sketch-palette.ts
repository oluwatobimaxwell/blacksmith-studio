import { createElement, type ReactNode } from 'react'
import { ArrowUpRight, Pencil, Square, Type } from 'lucide-react'
import type { SketchTool } from './sketch-types'

/** The drawing tools, in the order the editor offers them. */
const SKETCH_TOOLS: readonly { value: SketchTool; label: string; icon: ReactNode }[] = [
  { value: 'box', label: 'Box', icon: createElement(Square, { size: 15, 'aria-hidden': true }) },
  { value: 'arrow', label: 'Arrow', icon: createElement(ArrowUpRight, { size: 15, 'aria-hidden': true }) },
  { value: 'pen', label: 'Pen', icon: createElement(Pencil, { size: 15, 'aria-hidden': true }) },
  { value: 'text', label: 'Text', icon: createElement(Type, { size: 15, 'aria-hidden': true }) },
]

/** Colours for marks on a screenshot: they have to stand out on any page, so they are bright, not the app's own. */
export const SKETCH_COLORS: readonly { value: string; label: string }[] = [
  { value: '#ef4444', label: 'Red' },
  { value: '#facc15', label: 'Yellow' },
  { value: '#3b82f6', label: 'Blue' },
  { value: '#22c55e', label: 'Green' },
  { value: '#ffffff', label: 'White' },
]

/** The tools as icon-only segments, named for screen readers and on hover. */
export const SKETCH_TOOL_OPTIONS = SKETCH_TOOLS.map(({ value, label, icon }) => ({
  value,
  label: '',
  icon,
  ariaLabel: label,
  tooltip: label,
}))
