import type { ReactNode } from 'react'
import { Badge, Flex, Text } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { describeSprintProgress, getSprintStatus } from '@/shared/utils'

interface Props {
  sprint: Sprint
  actions?: ReactNode
}

/**
 * Status and timing, as one metadata row.
 *
 * The status is a `Badge` rather than a coloured pip beside monospace
 * text: it is a state-machine value, and the kit already has the atom
 * for that. Timing sits beside it in the same row at the same weight,
 * so sprint state reads as core context rather than as a note in the
 * corner.
 */
export function SprintStatusMeta({ sprint, actions }: Props) {
  const status = getSprintStatus(sprint)
  const { timing } = describeSprintProgress(sprint)

  return (
    <Flex align="center" gap="sm" flexShrink={0}>
      <Text fontFamily="mono" fontSize="11.5px" color="ink.subtle" letterSpacing="0.02em">
        {timing}
      </Text>
      <Badge intent={status.intent} size="sm">
        {status.label}
      </Badge>
      {actions && (
        <Flex align="center" pl="xs">
          {actions}
        </Flex>
      )}
    </Flex>
  )
}
