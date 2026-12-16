import {
  ArrowUpRight,
  Group,
  Hand,
  MousePointer2,
  Pencil,
  Square,
  StickyNote,
  Table2,
  Type,
  type LucideIcon,
} from 'lucide-react'
import type { ToolName } from '../../store/board-state'

export interface BoardToolOption {
  tool: ToolName
  label: string
  key: string
  icon: LucideIcon
  /** The tool whose menu it sits in, rather than on the bar itself. */
  within?: ToolName
}

/** The tools on the board's bar, with the keys that pick them. */
export const BOARD_TOOLS: readonly BoardToolOption[] = [
  { tool: 'select', label: 'Select', key: 'V', icon: MousePointer2 },
  { tool: 'hand', label: 'Hand', key: 'H', icon: Hand },
  { tool: 'make:text', label: 'Text', key: 'T', icon: Type },
  { tool: 'make:note', label: 'Note', key: 'N', icon: StickyNote },
  { tool: 'make:container', label: 'Group', key: 'G', icon: Group },
  { tool: 'make:shape', label: 'Shape', key: 'R', icon: Square },
  { tool: 'make:arrow', label: 'Arrow', key: 'A', icon: ArrowUpRight, within: 'make:shape' },
  { tool: 'make:table', label: 'Table', key: 'B', icon: Table2, within: 'make:shape' },
  { tool: 'make:stroke', label: 'Pen', key: 'P', icon: Pencil },
]

/** The tools with a button of their own on the bar. */
export const BAR_TOOLS = BOARD_TOOLS.filter((option) => !option.within)
