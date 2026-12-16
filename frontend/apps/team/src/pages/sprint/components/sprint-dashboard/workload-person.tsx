import { Avatar, Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import { TaskCodeChip } from '@/shared/components/task-code-chip'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import type { WorkloadRow } from '../../utils'

/** How many tasks a person keeps on show before the rest are counted. */
const SHOWN = 4

/** One person on the sprint: their face and name, how many tasks they have open, and those tasks by code, each a way
 *  into it. */
export function WorkloadPerson({ row, sprintId }: { row: WorkloadRow; sprintId: string }) {
  const p = useBuildPath()
  const hidden = row.openTasks.length - SHOWN
  return (
    <Flex
      as="li"
      direction="column"
      gap="xs"
      py="sm"
      borderTopWidth="1px"
      borderColor="border.subtle"
      _first={{ borderTopWidth: 0, pt: 0 }}
    >
      <Flex align="center" gap="sm" minW={0}>
        <Avatar size="xs" name={row.actor.name} src={row.actor.avatar_url || undefined} />
        <Text as="span" fontSize="13px" fontWeight={500} color="ink" noOfLines={1} flex={1}>
          {row.actor.name}
        </Text>
        <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0}>
          {row.open ? `${row.open} open` : 'All done'}
        </Text>
      </Flex>
      {row.openTasks.length > 0 && (
        <Flex wrap="wrap" gap="xs" pl="28px">
          {row.openTasks.slice(0, SHOWN).map((task) => (
            <Tooltip key={task.id} label={task.title} openDelay={300}>
              <span>
                <TaskCodeChip code={task.code} to={p.build(Path.TaskDetail, { sprintId, taskId: task.id })} />
              </span>
            </Tooltip>
          ))}
          {hidden > 0 && (
            <Text as="span" fontSize="11px" color="ink.faint" alignSelf="center">
              +{hidden}
            </Text>
          )}
        </Flex>
      )}
    </Flex>
  )
}
