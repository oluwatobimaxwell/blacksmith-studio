import { InnerSidebarSection, StudioInnerSidebar } from '@/shared/components/studio-frame'
import type { ThreatsSidebarState } from '../hooks'
import { FixSelectionBar } from './fix-selection-bar'
import { SelectFixesButton } from './select-fixes-button'
import { ThreatItem } from './threat-item'
import { FixTicketPicker, ThreatList, ThreatsPlace, ThreatViewItems } from '@/features/security'

/** The security center's own list: its tabs at the top, then the threats of the one shown by how bad, at the place
 *  picked on the map or everywhere, or why there are none; picking fixes from its head, and writing their tickets from
 *  its foot. */
export function SecuritySidebar({
  views,
  sections,
  tab,
  isLoading,
  empty,
  placeLabel,
  showAll,
  actions,
  selection,
}: ThreatsSidebarState) {
  return (
    <StudioInnerSidebar
      title="Threats"
      action={<SelectFixesButton selection={selection} />}
      footer={selection.isPicking ? <FixSelectionBar selection={selection} /> : undefined}
    >
      <InnerSidebarSection>
        <ThreatViewItems views={views} />
      </InnerSidebarSection>
      {placeLabel && <ThreatsPlace label={placeLabel} onShowAll={showAll} />}
      <ThreatList sections={sections} isLoading={isLoading} empty={empty}>
        {(row) => <ThreatItem key={row.group.key} row={row} tab={tab} selection={selection} />}
      </ThreatList>
      <FixTicketPicker actions={actions} />
    </StudioInnerSidebar>
  )
}
