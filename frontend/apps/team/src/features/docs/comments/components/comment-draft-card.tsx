import { HStack, VStack } from '@chakra-ui/react'
import { CommentCard, CommentInput, Text } from '@blacksmith/ui-kit'
import { AgentAvatar } from '@/shared/components/agent-avatar'
import { THE_AGENT } from '@/shared/utils/the-agent'
import type { CommentDraftState } from '../hooks/use-comment-draft'

/** A new comment for the agent: Enter sends it, Shift+Enter starts a new line, Escape puts it away. */
export function CommentDraftCard({
  draft,
  placeholder = 'Ask for a change to this text',
}: {
  draft: CommentDraftState
  placeholder?: string
}) {
  return (
    <CommentCard ref={draft.cardRef} isActive>
      <VStack align="stretch" spacing="xs">
        <HStack spacing="xs">
          <AgentAvatar size="2xs" />
          <Text as="span" fontSize="12.5px" fontWeight={500} color="accent.text">
            @{THE_AGENT.name}
          </Text>
        </HStack>
        <CommentInput
          value={draft.note}
          onChange={draft.setNote}
          onSend={draft.send}
          canSend={draft.canSend}
          onEscape={draft.close}
          label="Comment for the agent"
          placeholder={placeholder}
          sendLabel="Send to the agent"
          fontSize="13.5px"
        />
        {draft.error && (
          <Text fontSize="12px" color="danger" role="alert">
            {draft.error}
          </Text>
        )}
      </VStack>
    </CommentCard>
  )
}
