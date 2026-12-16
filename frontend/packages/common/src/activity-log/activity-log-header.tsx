import { Flex } from '@chakra-ui/react'
import { LiveDot, Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  count: number
  isLive: boolean
}

/** What the log is, whether it is still moving, and how much has happened. */
export function ActivityLogHeader({ title, count, isLive }: Props) {
  return (
    <Flex align="center" justify="space-between" gap="sm" mb="md">
      <Flex align="center" gap="xs">
        {isLive && <LiveDot intent="working" />}
        <Text fontSize="12px" fontWeight={600} color="ink">
          {title}
        </Text>
      </Flex>
      <Text fontSize="12px" color="ink.faint" sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {count} {count === 1 ? 'step' : 'steps'}
      </Text>
    </Flex>
  )
}
