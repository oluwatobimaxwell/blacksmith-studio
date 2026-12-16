import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { TaskStatusEnum } from '@blacksmith/api'
import { TASK_STATUS_META } from '@/shared/utils'

interface ActivityStatusChipProps {
  status: TaskStatusEnum | string
}

/** Tiny inline status indicator — dot + label, matches the rail
 *  StatusPill but typeset for the activity sentence. */
export function ActivityStatusChip({ status }: ActivityStatusChipProps) {
  const meta = TASK_STATUS_META[status as TaskStatusEnum]
  const label = meta?.label ?? humanize(String(status))
  const dotColor = meta?.dotColor ?? 'border'

  return (
    <Flex as="span" align="center" gap="sm" display="inline-flex" px="sm" borderRadius="xs">
      <Box w="6px" h="6px" borderRadius="full" bg={dotColor} flexShrink={0} />
      <Text as="span" fontSize="12.5px" color="ink" fontWeight={500} lineHeight="1.3">
        {label}
      </Text>
    </Flex>
  )
}

function humanize(value: string): string {
  return value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
}
