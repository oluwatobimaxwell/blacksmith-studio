import type { PageTab } from '@blacksmith/common/route-tabs'
import type { ThreatView } from '@/features/security'

/** The page's tabs: the threats lists, To fix, Fixed and Muted, each with how many it holds, then the map; and the one
 *  shown. */
export function threatTabs(
  views: readonly ThreatView<string>[],
  mapHref: string,
  isMap: boolean,
): { tabs: PageTab[]; active?: string } {
  return {
    tabs: [
      ...views.map((view) => ({ label: `${view.label} ${view.meta}`, href: view.to })),
      { label: 'Map', href: mapHref },
    ],
    active: isMap ? mapHref : views.find((view) => view.isActive)?.to,
  }
}
