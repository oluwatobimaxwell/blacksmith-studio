import { createElement } from 'react'
import {
  InnerSidebarHintMark,
  InnerSidebarItem,
  InnerSidebarSection,
  StudioInnerSidebar,
} from '@/shared/components/studio-frame'
import type { HomeSidebarGroup } from '../../utils'
import { SidebarCount } from './sidebar-count'

interface Props {
  projectName: string
  groups: HomeSidebarGroup[]
}

/** The project home's own list: its sections by group, each saying what is going on there at the end of its row. */
export function HomeSidebar({ projectName, groups }: Props) {
  return (
    <StudioInnerSidebar title={projectName}>
      {groups.map((group) => (
        <InnerSidebarSection key={group.title ?? 'top'} title={group.title}>
          {group.links.map((link) => (
            <InnerSidebarItem
              key={link.section}
              to={link.to}
              label={link.label}
              meta={link.meta}
              icon={createElement(link.icon, { size: 14 })}
              end={
                link.hint ? (
                  <InnerSidebarHintMark hint={link.hint} />
                ) : link.count > 0 ? (
                  <SidebarCount count={link.count} />
                ) : undefined
              }
              isActive={link.isActive}
            />
          ))}
        </InnerSidebarSection>
      ))}
    </StudioInnerSidebar>
  )
}
