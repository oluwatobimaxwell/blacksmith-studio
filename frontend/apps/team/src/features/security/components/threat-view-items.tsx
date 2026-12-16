import { InnerSidebarItem } from '@/shared/components/studio-frame'
import { FIX_TAB_ICONS, type ThreatView } from '../utils'

/** The threats lists, To fix, Fixed and Muted, as rows of a threats sidebar, the one shown marked. */
export function ThreatViewItems<To extends string | (() => void)>({ views }: { views: readonly ThreatView<To>[] }) {
  return (
    <>
      {views.map((view) => (
        <InnerSidebarItem
          key={view.tab}
          to={view.to}
          label={view.label}
          meta={view.meta}
          icon={FIX_TAB_ICONS[view.tab]}
          isActive={view.isActive}
        />
      ))}
    </>
  )
}
