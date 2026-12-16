import { ThreatSidebarItem, type FixTab, type ThreatRow } from '@/features/security'
import type { FixSelection } from '../hooks'
import { ThreatPickBox } from './threat-pick-box'

interface Props {
  row: ThreatRow
  tab: FixTab
  selection: FixSelection
}

/** One fix in the sidebar, opening it in the page's drawer, with a box to pick it with while fixes are picked. A fix to
 *  fix drags onto the security teammate's chat. */
export function ThreatItem({ row, tab, selection }: Props) {
  const { group } = row
  return (
    <ThreatSidebarItem
      group={group}
      tab={tab}
      to={row.to}
      meta={row.meta}
      isActive={row.isActive}
      end={selection.canPick(group) ? <ThreatPickBox group={group} selection={selection} /> : undefined}
      onDragStart={selection.drag && ((event) => selection.drag?.(event, group))}
    />
  )
}
