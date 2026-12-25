import { Workflow } from 'lucide-react'
import type { SegmentedControlOption } from '@blacksmith/ui-kit'
import { BOARD_LAYOUTS, type BoardView } from '@/pages/sprint'

/** The Flow board's ways of laying out its tickets: the board and the list, as a sprint has, and the flow itself. */
export type FlowView = BoardView | 'flow'

export const FLOW_LAYOUTS: SegmentedControlOption<FlowView>[] = [
  ...BOARD_LAYOUTS,
  { value: 'flow', label: '', ariaLabel: 'Flow', tooltip: 'Flow', icon: <Workflow size={13} aria-hidden /> },
]

/** How the page holds each layout: what it shows while it loads, and whether the layout fills the page under its head
 *  rather than running as long as it is. */
export const FLOW_LAYOUT_PAGE: Record<FlowView, { skeleton: BoardView; fillsPage: boolean }> = {
  kanban: { skeleton: 'kanban', fillsPage: false },
  table: { skeleton: 'table', fillsPage: false },
  flow: { skeleton: 'kanban', fillsPage: true },
}
