import { Info, ScrollText, SquareTerminal, type LucideIcon } from 'lucide-react'

export type LogsDrawerTab = 'logs' | 'details' | 'terminal'

interface DrawerTab {
  value: LogsDrawerTab
  label: string
  icon: LucideIcon
}

const TERMINAL_TAB: DrawerTab = { value: 'terminal', label: 'Terminal', icon: SquareTerminal }

/** The tabs of one service's drawer: all that is known about it first, then its logs, then, for those who manage the
 *  project, a terminal inside it. */
export function logsDrawerTabs(canOpenTerminal: boolean): DrawerTab[] {
  return [
    { value: 'details', label: 'Details', icon: Info },
    { value: 'logs', label: 'Logs', icon: ScrollText },
    ...(canOpenTerminal ? [TERMINAL_TAB] : []),
  ]
}
