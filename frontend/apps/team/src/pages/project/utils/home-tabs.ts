import type { PageTab } from '@blacksmith/common/route-tabs'
import type { HomeSectionGroup } from './home-section-groups'

/** The home's sections as its tabs, each with how many wait there, and the one open. */
export function homeTabs(groups: readonly HomeSectionGroup[]): { tabs: PageTab[]; active?: string } {
  const links = groups.flatMap((group) => group.links)
  return {
    tabs: links.map((link) => ({
      label: link.count > 0 ? `${link.label} ${link.count}` : link.label,
      href: link.to,
    })),
    active: links.find((link) => link.isActive)?.to,
  }
}
