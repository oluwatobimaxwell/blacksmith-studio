import { PlaceLink } from '@blacksmith/common/place'
import { Avatar, Flex, Link, RecordRow, Text, Tooltip } from '@blacksmith/ui-kit'
import type { WorkloadRow } from '../../utils'

/** How many tasks a person keeps on show before the rest are counted. */
const SHOWN = 4

/** One person on the sprint, as a row of the page's list: their face and name, how many tasks they have open, and
 *  those tasks by code, each a way into it. */
export function WorkloadPerson({ row, hrefOf }: { row: WorkloadRow; hrefOf: (taskId: string) => string }) {
  const hidden = row.openTasks.length - SHOWN
  return (
    <RecordRow
      isOnPage
      hasNestedControls
      start={<Avatar size="sm" name={row.actor.name} src={row.actor.avatar_url || undefined} />}
      title={row.actor.name}
      subtitle={
        <Flex as="span" wrap="wrap" columnGap="sm" rowGap="2px">
          <Text as="span">{row.open ? `${row.open} open` : 'All done'}</Text>
          {row.openTasks.slice(0, SHOWN).map((task) => (
            <Tooltip key={task.id} label={task.title} openDelay={300}>
              <Link
                as={PlaceLink}
                to={hrefOf(task.id)}
                color="ink.faint"
                _hover={{ color: 'ink', textDecoration: 'none' }}
              >
                {task.code}
              </Link>
            </Tooltip>
          ))}
          {hidden > 0 && (
            <Text as="span" color="ink.faint">
              +{hidden}
            </Text>
          )}
        </Flex>
      }
    />
  )
}
