import { Box, VStack } from '@chakra-ui/react'
import { Link as RouterLink } from 'react-router-dom'
import { Heading, Link, Text } from '@blacksmith/ui-kit'
import { useToolCall } from '../hooks/use-tool-call'
import { toolCallDetail, toolCallState, toolCallTitle } from '../utils'
import { ToolCallBadge } from './tool-call-badge'

interface ToolCallPanelProps {
  conversationId: string | undefined
  callId: string
  /** The task's own page. Routes belong to the app. */
  taskHref: (task: { id: string; sprintId: string }) => string
}

/** The right-panel body for one tool call: where it stands, and what it made. */
export function ToolCallPanel({ conversationId, callId, taskHref }: ToolCallPanelProps) {
  const call = useToolCall(conversationId, callId)

  if (!call) {
    return (
      <Box p="lg">
        <Text fontSize="13px" color="ink.muted">
          This step could not be found in the conversation.
        </Text>
      </Box>
    )
  }

  const state = toolCallState(call.card)
  const detail = state === 'failed' ? toolCallDetail(call.card) : ''
  const tasks = call.card?.tasks ?? []

  return (
    <VStack align="stretch" spacing="lg" p="lg">
      <VStack align="stretch" spacing="sm">
        <Box>
          <ToolCallBadge state={state} />
        </Box>
        <Heading as="h2" size="md" color="ink">
          {toolCallTitle(call.tool, state, call.card)}
        </Heading>
        {detail && (
          <Text fontSize="13px" color="ink.muted" lineHeight="1.6">
            {detail}
          </Text>
        )}
      </VStack>
      {tasks.length > 0 && (
        <VStack align="stretch" spacing="xs" as="ul" listStyleType="none">
          {tasks.map((task) => (
            <Box as="li" key={task.id}>
              <Link as={RouterLink} to={taskHref(task)} fontSize="14px">
                {task.code ? `${task.code} · ${task.title}` : task.title}
              </Link>
            </Box>
          ))}
        </VStack>
      )}
    </VStack>
  )
}
