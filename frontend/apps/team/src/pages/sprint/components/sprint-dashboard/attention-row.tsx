import { PlaceLink } from '@blacksmith/common/place'
import { Box } from '@chakra-ui/react'
import { RecordRow, Text } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import type { AttentionItem } from '@/shared/utils'

/** One task that needs someone, as a row of the page's list: a dot in how bad it is, its title and code, and why,
 *  opening the task. */
export function AttentionRow({ item, sprintId }: { item: AttentionItem; sprintId: string }) {
  const p = useBuildPath()
  return (
    <RecordRow
      isOnPage
      to={p.build(Path.TaskDetail, { sprintId, taskId: item.task.id })}
      linkAs={PlaceLink}
      start={<Box w="7px" h="7px" borderRadius="full" bg={item.tone} />}
      title={item.task.title}
      titleAfter={
        <Text as="span" fontSize="13px" color="ink.faint">
          {item.task.code}
        </Text>
      }
      end={
        <Text as="span" fontSize="13px" color={item.tone} whiteSpace="nowrap">
          {item.reason}
        </Text>
      }
    />
  )
}
