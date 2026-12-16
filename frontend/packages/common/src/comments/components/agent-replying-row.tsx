import { Box } from '@chakra-ui/react'
import { Avatar, Flex, Text, TypingIndicator } from '@blacksmith/ui-kit'
import type { AgentActor } from '../live'

interface AgentReplyingRowProps {
  agent?: AgentActor | null
}

export function AgentReplyingRow({ agent }: AgentReplyingRowProps) {
  return (
    <Flex gap="md" align="center" py="sm">
      <Avatar
        name={agent?.name ?? '…'}
        src={agent?.avatar_url || undefined}
        bg="surface.subtle"
        color="ink.subtle"
        size="sm"
        flexShrink={0}
      />
      <Flex align="center" gap="sm" flex={1} minW={0}>
        <Text as="span" fontSize="13px" color="ink.muted">
          {agent ? `${agent.name} is replying` : 'Someone is replying'}
        </Text>
        <Box>
          <TypingIndicator />
        </Box>
      </Flex>
    </Flex>
  )
}
