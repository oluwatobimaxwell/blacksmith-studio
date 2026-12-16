import { HStack } from '@chakra-ui/react'
import { Badge, Spinner } from '@blacksmith/ui-kit'
import { TOOL_CALL_STATUS, type ToolCallState } from '../utils'

export function ToolCallBadge({ state }: { state: ToolCallState }) {
  const status = TOOL_CALL_STATUS[state]
  return (
    <HStack spacing="xs" flexShrink={0}>
      {state === 'working' && <Spinner size="xs" aria-hidden />}
      <Badge intent={status.intent} size="sm">
        {status.label}
      </Badge>
    </HStack>
  )
}
