import type { ReactNode } from 'react'
import { Inbox, LayoutGrid } from 'lucide-react'
import { InnerSidebarHintMark, InnerSidebarItem, InnerSidebarSection } from '@/shared/components/studio-frame'
import type { SprintsSidebarModel } from '../hooks'

interface Props extends SprintsSidebarModel {
  /** Rows above the backlog in the top group, such as a chat's own tickets. */
  lead?: ReactNode
}

/** The project's work, as the work sidebar lists it wherever it sits: the backlog and every sprint in one group at the
 *  top, under whatever leads it, then the project's sprints by where they stand, each saying how it is going, the
 *  running one's status at the end of its row. */
export function SprintsSidebarBody({ overview, backlog, sections, lead }: Props) {
  return (
    <>
      <InnerSidebarSection>
        {lead}
        <InnerSidebarItem
          to={backlog.to}
          label="Backlog"
          icon={<Inbox size={14} aria-hidden />}
          isActive={backlog.isActive}
        />
        <InnerSidebarItem
          to={overview.to}
          label="All sprints"
          icon={<LayoutGrid size={14} aria-hidden />}
          isActive={overview.isActive}
        />
      </InnerSidebarSection>
      {sections.map((section) => (
        <InnerSidebarSection key={section.title} title={section.title} count={section.rows.length}>
          {section.rows.map((row) => (
            <InnerSidebarItem
              key={row.key}
              to={row.to}
              label={row.label}
              code={row.code}
              meta={row.meta}
              end={row.hint && <InnerSidebarHintMark hint={row.hint} />}
              isActive={row.isActive}
            />
          ))}
        </InnerSidebarSection>
      ))}
    </>
  )
}
