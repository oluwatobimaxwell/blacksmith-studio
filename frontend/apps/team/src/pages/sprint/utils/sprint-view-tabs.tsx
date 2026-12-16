import { LayoutDashboard, ListTodo } from 'lucide-react'
import type { ViewTab } from '@/shared/components/view-tabs'
import type { SprintViewMode } from '../hooks/use-sprint-view'

/** The sprint's two tabs: its tasks, with how many the board draws, and its dashboard. */
export const sprintViewTabs = (taskCount: number): ViewTab<SprintViewMode>[] => [
  { value: 'tasks', label: 'Tasks', icon: <ListTodo size={14} aria-hidden />, count: taskCount },
  { value: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={14} aria-hidden /> },
]
