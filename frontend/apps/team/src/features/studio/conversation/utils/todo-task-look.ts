import { Circle, CircleCheck, CircleDot, type LucideIcon } from 'lucide-react'
import type { TodoStatus } from '@blacksmith/common'

/** How a task of the agent's list is drawn by where it stands: done ones quiet and struck through, the one under way
 *  in full ink, the rest waiting. */
export const TODO_TASK_LOOK: Record<
  TodoStatus,
  { icon: LucideIcon; iconColor: string; color: string; isStruck: boolean; label: string }
> = {
  completed: { icon: CircleCheck, iconColor: 'ink.faint', color: 'ink.faint', isStruck: true, label: 'Done' },
  in_progress: { icon: CircleDot, iconColor: 'accent', color: 'ink', isStruck: false, label: 'Under way' },
  pending: { icon: Circle, iconColor: 'ink.faint', color: 'ink.muted', isStruck: false, label: 'To do' },
}
