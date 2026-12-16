import pluralize from 'pluralize'
import { Ticket } from 'lucide-react'
import { Button, Flex, Text } from '@blacksmith/ui-kit'
import type { FixSelection } from '../hooks'

/** At the sidebar's foot while fixes are being picked: how many, picking the rest, cancelling, and writing their
 *  tickets together. */
export function FixSelectionBar({ selection }: { selection: FixSelection }) {
  if (!selection.isPicking) return null
  return (
    <Flex align="center" gap="sm" px="sm" py="xs" borderRadius="md" bg="surface.subtle" wrap="wrap">
      <Text fontSize="13px" fontWeight={500}>
        {selection.count} selected
      </Text>
      {selection.count < selection.pickableCount && (
        <Button variant="subtle" size="xs" onClick={selection.pickAll}>
          Select all {selection.pickableCount}
        </Button>
      )}
      <Button variant="subtle" size="xs" onClick={selection.stop}>
        Cancel
      </Button>
      <Flex flex={1} />
      <Button
        variant="primary"
        size="sm"
        leftIcon={<Ticket size={13} aria-hidden />}
        isLoading={selection.isCreating}
        isDisabled={selection.count === 0}
        onClick={selection.createTickets}
      >
        Create {pluralize('fix ticket', selection.count, true)}
      </Button>
    </Flex>
  )
}
