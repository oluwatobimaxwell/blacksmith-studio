import type { ProjectDocument } from '@blacksmith/api'
import { InnerSidebarSection } from '@/shared/components/studio-frame'
import type { DocsSidebarGroup } from '../utils'
import { DocSidebarItem } from './doc-sidebar-item'

interface Props<To> {
  groups: readonly DocsSidebarGroup<To>[]
  /** An artifact's own page, which the chat opens it at once dropped there. */
  hrefOf: (doc: ProjectDocument) => string
}

/** An artifacts sidebar's lists, by group. */
export function DocsSidebarLists<To extends string | (() => void)>({ groups, hrefOf }: Props<To>) {
  return (
    <>
      {groups.map((group) => (
        <InnerSidebarSection key={group.title} title={group.title} count={group.rows.length}>
          {group.rows.map((row) => (
            <DocSidebarItem
              key={row.doc.id}
              doc={row.doc}
              to={row.to}
              href={hrefOf(row.doc)}
              meta={row.meta}
              isActive={row.isActive}
            />
          ))}
        </InnerSidebarSection>
      ))}
    </>
  )
}
