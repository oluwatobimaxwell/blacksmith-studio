import { MessagesSquare } from 'lucide-react'
import { ThreatList, ThreatSidebarItem, ThreatsPlace, ThreatViewItems } from '@/features/security/components'
import {
  InnerSidebarItem,
  InnerSidebarPanel,
  InnerSidebarSection,
  InnerSidebarToggle,
  SUB_BAR_HEIGHT,
} from '@/shared/components/studio-frame'
import type { StudioSecurity } from '../hooks/use-studio-security'
import { ChatThreatsPanel } from './chat-threats-panel'

interface Props {
  security: StudioSecurity
  /** Folds the panel away, leaving the scanner. */
  onFold: () => void
}

/** Beside the scanner, as the Security page's sidebar: its lists, To fix, Fixed and Muted, and this chat's, then the
 *  threats of the one shown by how bad, at the place picked on the radar or everywhere; a threat opens in a drawer. */
export function ThreatsPanel({ security, onFold }: Props) {
  const { tab } = security
  return (
    <InnerSidebarPanel
      headHeight={SUB_BAR_HEIGHT}
      title="Threats"
      action={<InnerSidebarToggle isCollapsed={false} onToggle={onFold} side="right" label="Hide the threats" />}
    >
      <InnerSidebarSection>
        <ThreatViewItems views={security.views} />
        <InnerSidebarItem
          to={() => security.setTab('chat')}
          label="This chat"
          meta={String(security.handed.length)}
          icon={<MessagesSquare size={14} aria-hidden />}
          isActive={tab === 'chat'}
        />
      </InnerSidebarSection>
      {tab !== 'chat' && security.placeLabel && (
        <ThreatsPlace label={security.placeLabel} onShowAll={security.showAll} />
      )}
      {tab === 'chat' ? (
        <ChatThreatsPanel handed={security.handed} onOpen={security.open} onDrag={security.dragThreat} />
      ) : (
        <ThreatList sections={security.sections} isLoading={security.isListLoading} empty={security.empty}>
          {(row) => (
            <ThreatSidebarItem
              key={row.group.key}
              group={row.group}
              tab={tab}
              to={row.to}
              meta={row.meta}
              isActive={row.isActive}
              onDragStart={security.dragFix && ((event) => security.dragFix?.(event, row.group))}
            />
          )}
        </ThreatList>
      )}
    </InnerSidebarPanel>
  )
}
