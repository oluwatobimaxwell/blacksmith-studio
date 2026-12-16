import { createElement } from 'react'
import {
  InnerSidebarItem,
  InnerSidebarSection,
  StudioInnerSidebar,
  type InnerSidebarGroup,
} from '@/shared/components/studio-frame'
import { sidebarPlaces } from '../utils/settings-sidebar'

/** The project settings' own list: its sections by group, and the danger zone apart at the foot of the sidebar. */
export function SettingsSidebar({ sections }: { sections: InnerSidebarGroup[] }) {
  const { list, foot } = sidebarPlaces(sections)
  const rows = (group: InnerSidebarGroup) =>
    group.rows.map((row) => (
      <InnerSidebarItem
        key={row.to}
        to={row.to}
        label={row.label}
        icon={createElement(row.icon, { size: 14 })}
        isActive={row.isActive}
      />
    ))
  return (
    <StudioInnerSidebar title="Settings" footer={foot.length > 0 ? foot.map(rows) : undefined}>
      {list.map((group) => (
        <InnerSidebarSection key={group.title} title={group.title}>
          {rows(group)}
        </InnerSidebarSection>
      ))}
    </StudioInnerSidebar>
  )
}
