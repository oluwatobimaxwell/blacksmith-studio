import { Flex } from '@chakra-ui/react'
import { getFirstName } from '@blacksmith/common'
import { describeActivityGroup, type ActivityGroup, type GroupableEvent } from '@blacksmith/common/sprint-activity'
import { Text } from '@blacksmith/ui-kit'
import { relativeTime } from '../../utils'

interface LatestLineProps {
  group: ActivityGroup<GroupableEvent>
}

export function LatestLine({ group }: LatestLineProps) {
  const { latest } = group

  return (
    <Flex align="baseline" gap="md" minW={0}>
      <Text as="span" fontSize="13.5px" color="ink.muted" lineHeight="1.6" noOfLines={1} flex={1} minW={0}>
        <Text as="span" color="ink" fontWeight={500}>
          {getFirstName(latest.actor?.name) || 'Someone'}
        </Text>{' '}
        {describeActivityGroup(group)}
      </Text>
      <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0} sx={{ fontFeatureSettings: '"tnum"' }}>
        {relativeTime(latest.created_at)}
      </Text>
    </Flex>
  )
}
