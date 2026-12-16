import { Avatar, AvatarStack, Flex, Text } from '@blacksmith/ui-kit'
import type { Actor, Task } from '@blacksmith/api'

/**
 * Who is on a task, wherever a task is rendered.
 *
 * Shared rather than per-view because "who owns this" is one fact,
 * and it had two renderers: the kanban card read `task.assignee` (the
 * serialized `Actor`, with a real name and avatar) while the table
 * read the raw `assignee_user` id and printed the literal string
 * `'User'` for anybody who wasn't the viewer. Every teammate showed
 * up in the table as "User" with a "U" avatar. One component means a
 * field added to `Actor` reaches both surfaces at once.
 *
 * `variant` covers the only real difference, the size: the card's
 * Owner field, or the table's cell, so the two views stay visually
 * themselves without forking the logic.
 *
 * Two actors is a real case, not a fallback: on a professional project
 * a ticket carries the person accountable for it and the agent writing
 * it, and a board that showed only the first would say a ticket nobody
 * has started is sitting with its owner.
 */
interface TaskAssigneesProps {
  task: Task
  isYours: boolean
  variant?: 'field' | 'table'
}

const SIZES = {
  table: { avatar: 'xs', name: '11.5px', empty: '11.5px' },
  field: { avatar: 'xs', name: '13px', empty: '12px' },
} as const

export function TaskAssignees({ task, isYours, variant = 'field' }: TaskAssigneesProps) {
  const size = SIZES[variant]
  const assignees = collectAssignees(task)

  if (assignees.length === 0) {
    return (
      <Text as="span" fontSize={size.empty} color="ink.faint" fontFamily="mono" fontStyle="italic">
        Unassigned
      </Text>
    )
  }

  if (assignees.length === 1) {
    const [actor] = assignees as [Actor]
    return (
      <Flex align="center" gap="sm" minW={0}>
        <Avatar size={size.avatar} name={actor.name} src={actor.avatar_url || undefined} />
        <Text
          as="span"
          fontSize={size.name}
          fontWeight={isYours ? 600 : 500}
          color={isYours ? 'accent.text' : 'ink'}
          noOfLines={1}
        >
          {isYours ? 'You' : actor.name}
        </Text>
      </Flex>
    )
  }

  return (
    <AvatarStack
      size="sm"
      items={assignees.map((a) => ({
        key: a.id,
        name: a.name,
        src: a.avatar_url || undefined,
      }))}
      spacing="-6px"
      borderColor={isYours ? 'accent.soft' : 'surface.paper'}
    />
  )
}

/** Owner first, then whoever is writing it. The order is the order
 *  the stack draws in, and the owner is the one a reader is scanning
 *  for. */
function collectAssignees(task: Task): Actor[] {
  const actors: Actor[] = []
  if (task.assignee) actors.push(task.assignee)
  if (task.teammate) actors.push(task.teammate)
  return actors
}
