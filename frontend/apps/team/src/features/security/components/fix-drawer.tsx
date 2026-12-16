import { MessageSquarePlus } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import type { FixTicket } from '@blacksmith/api'
import { Severity } from '@blacksmith/common/review'
import { Badge, Button, DrawerPanel } from '@blacksmith/ui-kit'
import type { FixActionsApi } from '../hooks'
import { FINDING_KINDS, toThreatRef, type FixGroup, type FixTab, type ThreatRef } from '../utils'
import { FixActions } from './fix-actions'
import { FixDetail } from './fix-detail'

interface Props {
  /** The fix opened, as the list reads it now; null once it has left the tab, as a muted one does. */
  group: FixGroup | null
  isOpen: boolean
  onClose: () => void
  /** The tab it was opened from: open, fixed or muted. */
  tab: FixTab
  actions: FixActionsApi
  /** Opens its ticket where it is read; its page otherwise. */
  onOpenTicket?: (ticket: FixTicket) => void
  /** Hands one still to fix to a chat, from its title row. */
  onPick?: (threat: ThreatRef) => void
}

/** A fix opened from the threats list, from the right: what kind, what it is and what to do, then the detail, and at
 *  its foot muting it and its ticket. */
export function FixDrawer({ group, isOpen, onClose, tab, actions, onOpenTicket, onPick }: Props) {
  if (!group) return null
  const severity = Severity.describe(group.severity)
  const offered = actions.offered(group, tab)
  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={onClose}
      placement="right"
      size="md"
      eyebrow={FINDING_KINDS[group.kind].name}
      title={group.title}
      subtitle={group.action}
      titleEnd={
        <HStack spacing="sm">
          <Badge intent={severity.intent}>{severity.label}</Badge>
          {onPick && tab === 'open' && (
            <Button
              size="xs"
              variant="soft"
              leftIcon={<MessageSquarePlus size={13} aria-hidden />}
              onClick={() => onPick(toThreatRef(group))}
            >
              Add to chat
            </Button>
          )}
        </HStack>
      }
      footer={
        offered ? (
          <FixActions group={group} offered={offered} actions={actions} onOpenTicket={onOpenTicket} />
        ) : undefined
      }
    >
      <FixDetail group={group} />
    </DrawerPanel>
  )
}
