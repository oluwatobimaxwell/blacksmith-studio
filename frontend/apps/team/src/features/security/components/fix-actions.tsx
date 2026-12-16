import { Link as RouterLink } from 'react-router-dom'
import type { FixTicket } from '@blacksmith/api'
import { Bell, BellOff, Ticket } from 'lucide-react'
import { Button, ConfirmModal, Flex, TextareaField } from '@blacksmith/ui-kit'
import type { FixGroup, OfferedFixActions } from '../utils'
import { useMuteConfirm, type FixActionsApi } from '../hooks'

interface Props {
  group: FixGroup
  offered: OfferedFixActions
  actions: FixActionsApi
  /** Opens its ticket where the reader is, as the studio's Tickets tab does; its own page when not given. */
  onOpenTicket?: (ticket: FixTicket) => void
}

/** At the foot of an opened fix: mute it, once confirmed with an optional note, or open it again on the left; its
 *  ticket, or writing one, on the right. */
export function FixActions({ group, offered, actions, onOpenTicket }: Props) {
  const muting = useMuteConfirm(group, actions)
  const { ticket } = group
  return (
    <Flex align="center" gap="sm" w="full">
      {offered.mute === 'mute' && (
        <Button variant="subtle" size="sm" leftIcon={<BellOff size={13} aria-hidden />} onClick={muting.open}>
          Mute
        </Button>
      )}
      {offered.mute === 'unmute' && (
        <Button
          variant="subtle"
          size="sm"
          leftIcon={<Bell size={13} aria-hidden />}
          isLoading={actions.isMuting}
          onClick={() => actions.setMuted(group, false)}
        >
          Unmute
        </Button>
      )}
      <Flex flex={1} />
      {ticket && (
        <Button
          {...(onOpenTicket
            ? { onClick: () => onOpenTicket(ticket) }
            : { as: RouterLink, to: actions.ticketHref(ticket) })}
          variant="secondary"
          size="sm"
          leftIcon={<Ticket size={13} aria-hidden />}
        >
          Open {ticket.code}
        </Button>
      )}
      {offered.createTicket && (
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Ticket size={13} aria-hidden />}
          isLoading={actions.isWriting}
          onClick={() => actions.writeTickets([group])}
        >
          Create fix ticket
        </Button>
      )}
      <ConfirmModal
        isOpen={muting.isOpen}
        onClose={muting.close}
        onConfirm={muting.confirm}
        isLoading={actions.isMuting}
        title="Mute this?"
        confirmLabel="Mute"
        description={
          <TextareaField
            label="Why (optional)"
            helper="Kept with it on the Muted tab. Scans that find it again leave it muted."
            placeholder="A test key, never deployed"
            value={muting.note}
            onChange={(event) => muting.setNote(event.target.value)}
            rows={3}
          />
        }
      />
    </Flex>
  )
}
