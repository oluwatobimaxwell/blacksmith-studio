import type { DragEvent, ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { RecordRow, Text } from '@blacksmith/ui-kit'
import { FINDING_KINDS, threatIconColor, type FixGroup, type FixTab } from '../utils'

interface Props {
  group: FixGroup
  /** The list it is in: tinted by how bad only while it is to fix. */
  tab: FixTab
  to: string
  /** The change it makes and where. */
  meta: string
  /** At the row's end in place of its ticket. */
  end?: ReactNode
  onDragStart?: (event: DragEvent) => void
}

/** One fix as a row of the security page's list: its package, secret, setting or environment problem tinted by how
 *  bad while it is to fix, the change it makes and where in a grey line, and its ticket once written. */
export function ThreatPageRow({ group, tab, to, meta, end, onDragStart }: Props) {
  const Icon = FINDING_KINDS[group.kind].icon
  return (
    <RecordRow
      isOnPage
      to={to}
      start={
        <Box as="span" display="inline-flex" color={threatIconColor(group, tab)}>
          <Icon size={15} aria-hidden />
        </Box>
      }
      title={group.title}
      subtitle={meta || undefined}
      hasNestedControls={end !== undefined}
      end={
        end ??
        (group.ticket && (
          <Text as="span" fontSize="13px" color="ink.faint" title={`Fix ticket ${group.ticket.code}`}>
            {group.ticket.code}
          </Text>
        ))
      }
      onDragStart={onDragStart}
    />
  )
}
