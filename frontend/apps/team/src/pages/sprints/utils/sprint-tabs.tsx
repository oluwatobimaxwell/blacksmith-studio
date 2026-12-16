import { Archive, CalendarClock, CheckCircle2, PlayCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import type { SprintStatusEnum } from '@blacksmith/api'

export type SprintTab = Exclude<SprintStatusEnum, 'draft'>

/** The Sprints table's tabs, in the order a sprint lives them, each with what it shows when it has none. */
export const SPRINT_TABS: { value: SprintTab; label: string; icon: ReactNode; empty: string }[] = [
  {
    value: 'active',
    label: 'Active',
    icon: <PlayCircle size={14} aria-hidden />,
    empty: 'No sprint is running. Start a planned one, or plan the next.',
  },
  {
    value: 'planned',
    label: 'Upcoming',
    icon: <CalendarClock size={14} aria-hidden />,
    empty: 'Committed sprints that have not started yet show up here.',
  },
  {
    value: 'completed',
    label: 'Completed',
    icon: <CheckCircle2 size={14} aria-hidden />,
    empty: 'Sprints the team finished show up here.',
  },
  {
    value: 'archived',
    label: 'Archived',
    icon: <Archive size={14} aria-hidden />,
    empty: 'Sprints shelved before they finished show up here.',
  },
]
