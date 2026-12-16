import { CornerDownLeft, MessageSquarePlus, X } from 'lucide-react'
import { Button, Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import type { TicketChoice } from '../hooks/use-ticket-choice'
import { workingSummary } from '../utils/working-summary'

/** The agent asking where to work a ticket handed to a chat that already works another, as one slim strip over the
 *  box: here beside the rest, which it leads with, or in a new chat of its own, which the page turns to. Put off, the
 *  ticket waits in the box. */
export function TicketChoiceCard({ choice }: { choice: TicketChoice }) {
  const { ask } = choice
  if (!ask) return null
  return (
    <Flex
      align="center"
      gap="sm"
      wrap="wrap"
      mb="xs"
      pl="md"
      pr="xs"
      py="xs"
      minH="48px"
      borderRadius="xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.raised"
    >
      <Flex align="baseline" gap="sm" flex={1} minW="200px">
        <Text as="span" fontSize="13px" fontWeight={600} color="ink" flexShrink={0}>
          Where should I work on {ask.ticket.code}?
        </Text>
        <Text as="span" fontSize="12.5px" color="ink.faint" noOfLines={1} minW={0}>
          {ask.ticket.title}
        </Text>
      </Flex>
      <Flex align="center" gap="xs" flexShrink={0}>
        <Tooltip label={`Beside ${workingSummary(ask.working)}, on this chat's branch`} placement="top" openDelay={300}>
          <Button
            size="sm"
            variant="primary"
            leftIcon={<CornerDownLeft size={13} aria-hidden />}
            onClick={choice.here}
            isDisabled={choice.isStarting}
          >
            Work on it here
          </Button>
        </Tooltip>
        <Tooltip label="Its own chat, branch and pull request" placement="top" openDelay={300}>
          <Button
            size="sm"
            variant="subtle"
            leftIcon={<MessageSquarePlus size={13} aria-hidden />}
            onClick={choice.newChat}
            isLoading={choice.isStarting}
          >
            New chat
          </Button>
        </Tooltip>
        <IconButton
          aria-label="Not now"
          icon={<X size={14} />}
          variant="ghost"
          size="sm"
          color="ink.faint"
          onClick={choice.dismiss}
          isDisabled={choice.isStarting}
        />
      </Flex>
    </Flex>
  )
}
