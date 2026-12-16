import type { ReactNode } from 'react'
import { Flex, RecordRow, Text, Avatar } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '../../../utils'
import type { ActivityEntry } from '../utils'

interface Props {
  entry: ActivityEntry
  onOpen: () => void
  end?: ReactNode
}

/** One daily update. */
export function ActivityRow({ entry, onOpen, end }: Props) {
  const { standup, developerName, avatarUrl } = entry

  return (
    <RecordRow
      title={developerName}
      subtitle={
        <Flex direction="column" gap="3px" minW={0}>
          {standup.shipped && (
            <Text fontSize="12.5px" color="ink.subtle" lineHeight="1.45" noOfLines={2}>
              {standup.shipped}
            </Text>
          )}
          <Text variant="muted" fontSize="11.5px" noOfLines={1}>
            {standup.project.name} · {formatRelativeTime(standup.created_at)}
          </Text>
        </Flex>
      }
      start={<Avatar src={avatarUrl || undefined} name={developerName} size="sm" />}
      end={end}
      onClick={onOpen}
      aria-label={`Open ${developerName}'s update`}
    />
  )
}
