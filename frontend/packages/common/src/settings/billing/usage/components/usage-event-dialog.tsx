import { Activity } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Button, Dialog, Text } from '@blacksmith/ui-kit'
import type { UsageHistoryEvent } from '@blacksmith/api'
import { formatLongDateTime } from '../../utils/format'
import { UsageEventDetails } from './usage-event-details'

interface Props {
  event: UsageHistoryEvent | null
  onClose: () => void
}

/**
 * One AI call, opened.
 *
 * The list answers what was spent. This answers what it was spent
 * on: how much the call had to read, how much it wrote back, and who
 * it was working for. Somebody looking at a bill that surprised them
 * is looking for exactly that, and until now it was recorded and
 * never shown.
 */
export function UsageEventDialog({ event, onClose }: Props) {
  const tokens = event
    ? event.input_tokens + event.output_tokens + event.cached_input_tokens + event.cache_creation_input_tokens
    : 0

  return (
    <Dialog
      isOpen={event !== null}
      onClose={onClose}
      size="md"
      icon={<Activity size={17} aria-hidden />}
      title={event?.label ?? 'AI call'}
      description={event ? formatLongDateTime(event.created_at) : ''}
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      {event && (
        <Flex direction="column" gap="lg">
          <Flex
            justify="space-between"
            align="flex-start"
            gap="md"
            borderWidth="1px"
            borderColor="border.subtle"
            borderRadius="lg"
            bg="surface.subtle"
            px="lg"
            py="md"
          >
            <Box minW={0}>
              <Text fontSize="16px" fontWeight="600" color="ink">
                {event.credits_charged.toLocaleString()} credits
              </Text>
              <Text fontSize="12px" color="ink.muted" mt="xs">
                {tokens.toLocaleString()} tokens in total
              </Text>
            </Box>
          </Flex>

          <UsageEventDetails event={event} />

          <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6">
            Credits are worked out from the tokens this call read and wrote. Flat charges, like planning a sprint, are
            billed on their own and do not appear here.
          </Text>
        </Flex>
      )}
    </Dialog>
  )
}
