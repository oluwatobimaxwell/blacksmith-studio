import { Columns3, Rows3 } from 'lucide-react'
import type { SegmentedControlOption } from '@blacksmith/ui-kit'
import type { BoardView } from '../hooks/use-board-view'

/** The two ways the Tasks tab lays out the work, as its switch offers them: icons, named in a tooltip. */
export const BOARD_LAYOUTS: SegmentedControlOption<BoardView>[] = [
  { value: 'kanban', label: '', ariaLabel: 'Board', tooltip: 'Board', icon: <Columns3 size={13} aria-hidden /> },
  { value: 'table', label: '', ariaLabel: 'List', tooltip: 'List', icon: <Rows3 size={13} aria-hidden /> },
]
