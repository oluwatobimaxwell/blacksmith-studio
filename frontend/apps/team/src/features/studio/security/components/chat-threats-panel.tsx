import type { DragEvent } from 'react'
import { ShieldAlert } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { InnerSidebarItem, InnerSidebarNote, InnerSidebarSection } from '@/shared/components/studio-frame'
import type { ThreatRef } from '@/features/security/utils'
import type { HandedThreat } from '../utils/handed-threats'

interface Props {
  handed: readonly HandedThreat[]
  onOpen: (key: string) => void
  /** Hands a threat still to fix to the chat again, dropped on its composer. */
  onDrag: (event: DragEvent, threat: ThreatRef) => void
}

/** The threats handed to this chat, the latest first, each tinted by how bad and opened while it is to fix; or that
 *  none were. */
export function ChatThreatsPanel({ handed, onOpen, onDrag }: Props) {
  if (!handed.length) {
    return (
      <InnerSidebarNote>No threats in this chat yet. Open one from To fix and add it to the chat.</InnerSidebarNote>
    )
  }
  return (
    <InnerSidebarSection title="Handed to this chat" count={handed.length}>
      {handed.map(({ threat, isOpen }) => (
        <InnerSidebarItem
          key={threat.key}
          to={isOpen ? () => onOpen(threat.key) : undefined}
          label={threat.title}
          meta={isOpen ? `${threat.severity} · ${threat.where}` : 'Fixed or muted'}
          icon={
            <Box as="span" color={isOpen ? threat.color : 'ink.faint'}>
              <ShieldAlert size={13} aria-hidden />
            </Box>
          }
          isActive={false}
          onDragStart={isOpen ? (event) => onDrag(event, threat) : undefined}
        />
      ))}
    </InnerSidebarSection>
  )
}
