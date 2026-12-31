import type { ReactNode } from 'react'
import { LayoutGrid, List } from 'lucide-react'
import type { MachineView } from './machine-view'

/** The head's switch between the machines as a grid and as a list. */
export const MACHINE_VIEW_OPTIONS: {
  value: MachineView
  label: string
  icon: ReactNode
  ariaLabel: string
  tooltip: string
}[] = [
  { value: 'grid', label: '', icon: <LayoutGrid size={14} />, ariaLabel: 'Grid', tooltip: 'Grid' },
  { value: 'list', label: '', icon: <List size={14} />, ariaLabel: 'List', tooltip: 'List' },
]
