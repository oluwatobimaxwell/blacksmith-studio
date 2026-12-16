import type { LucideIcon } from 'lucide-react'
import type { InnerSidebarHint } from '@/shared/components/studio-frame'
import { HOME_SECTIONS, homeSectionHref, type HomeSection } from './home-sections'

/** One section as the home's inner sidebar lists it. */
export interface HomeSidebarLink {
  section: HomeSection
  label: string
  icon: LucideIcon
  to: string
  /** Under its name, such as the running sprint. */
  meta?: string
  /** How many wait there, shown at the end of its row when there are any and it says nothing else there. */
  count: number
  /** What is going on there, at the end of its row. */
  hint?: InnerSidebarHint
  isActive: boolean
}

export interface HomeSidebarGroup {
  /** Unset for the group at the top. */
  title?: string
  links: HomeSidebarLink[]
}

/** What each section's row carries besides its name. */
export type HomeSidebarFacts = Partial<Record<HomeSection, { meta?: string; count?: number; hint?: InnerSidebarHint }>>

/** The home's sections by group, in order, the one open marked. */
export function homeSidebarGroups(homeHref: string, open: HomeSection, facts: HomeSidebarFacts): HomeSidebarGroup[] {
  const groups: HomeSidebarGroup[] = []
  for (const info of HOME_SECTIONS) {
    const link: HomeSidebarLink = {
      section: info.id,
      label: info.label,
      icon: info.icon,
      to: homeSectionHref(homeHref, info.id),
      meta: facts[info.id]?.meta,
      count: facts[info.id]?.count ?? 0,
      hint: facts[info.id]?.hint,
      isActive: info.id === open,
    }
    const last = groups[groups.length - 1]
    if (last && last.title === info.group) last.links.push(link)
    else groups.push({ title: info.group, links: [link] })
  }
  return groups
}
