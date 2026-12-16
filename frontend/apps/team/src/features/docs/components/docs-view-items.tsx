import { InnerSidebarItem } from '@/shared/components/studio-frame'
import type { DocsViewRow } from '../utils'

/** The artifacts' views, every one or only those unread, as rows of an artifacts sidebar, the one shown marked. */
export function DocsViewItems<To extends string | (() => void)>({ views }: { views: readonly DocsViewRow<To>[] }) {
  return (
    <>
      {views.map((view) => (
        <InnerSidebarItem key={view.view} to={view.to} label={view.label} meta={view.meta} isActive={view.isActive} />
      ))}
    </>
  )
}
