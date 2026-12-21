import { AvatarStack } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { taskActors } from '@/shared/utils'

/**
 * Who is on a task, by their faces, at the end of its row or card: on a professional project the person accountable
 * for it and the agent writing it, so a ticket nobody has started never reads as sitting with its owner. Nothing when
 * no one is.
 */
export function TaskAssignees({ task }: { task: Task }) {
  const assignees = taskActors(task)
  if (assignees.length === 0) return null
  return (
    <AvatarStack
      size="xs"
      items={assignees.map((a) => ({ key: a.id, name: a.name, src: a.avatar_url || undefined }))}
      spacing="-6px"
      borderColor="surface.subtle"
    />
  )
}
