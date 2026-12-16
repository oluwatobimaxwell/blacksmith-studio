import type { DragEvent, ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { InnerSidebarItem } from '@/shared/components/studio-frame'
import { FINDING_KINDS, SEVERITY_LOOK, type FixGroup, type FixTab } from '../utils'

interface Props {
  group: FixGroup
  /** The list it is in: tinted by how bad only while it is to fix. */
  tab: FixTab
  /** Its address, or what opens it in place. */
  to: string | (() => void)
  /** The change it makes and where, on hover. */
  meta: string
  isActive: boolean
  /** At the row's end in place of its ticket. */
  end?: ReactNode
  onDragStart?: (event: DragEvent) => void
}

/** One fix in a threats sidebar: its package, secret, setting or environment problem tinted by how bad while it is to
 *  fix, the change it makes and where on hover, and its ticket once written. */
export function ThreatSidebarItem({ group, tab, to, meta, isActive, end, onDragStart }: Props) {
  const Icon = FINDING_KINDS[group.kind].icon
  const ticket = group.ticket && (
    <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" title={`Fix ticket ${group.ticket.code}`}>
      {group.ticket.code}
    </Text>
  )
  return (
    <InnerSidebarItem
      to={to}
      label={group.title}
      meta={meta}
      icon={
        <Box as="span" color={tab === 'open' ? SEVERITY_LOOK[group.severity].color : 'ink.faint'}>
          <Icon size={13} aria-hidden />
        </Box>
      }
      end={end ?? ticket}
      isActive={isActive}
      onDragStart={onDragStart}
    />
  )
}
