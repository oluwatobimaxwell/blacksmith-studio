import { Box } from '@chakra-ui/react'
import type { TaskStatusEnum } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@/shared/utils'

interface TaskRowStatusProps {
  code?: string
  status?: TaskStatusEnum
}

/** A saved task's code, and where it stands once the sprint is under way. Nothing for a task not saved yet. */
export function TaskRowStatus({ code, status }: TaskRowStatusProps) {
  if (!code) return null
  const meta = status && status !== 'draft' ? TASK_STATUS_META[status] : undefined
  return (
    <Flex align="center" gap="sm">
      <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint">
        {code}
      </Text>
      {meta && (
        <Flex as="span" align="center" gap="xs">
          <Box w="6px" h="6px" borderRadius="full" bg={meta.dotColor} aria-hidden />
          <Text as="span" fontSize="11px" color="ink.muted">
            {meta.label}
          </Text>
        </Flex>
      )}
    </Flex>
  )
}
