import type { LucideIcon } from 'lucide-react'

/** A page an inner sidebar opens, and the group it sits under. */
export interface InnerSidebarLink {
  to: string
  label: string
  icon: LucideIcon
  /** Its group's name; none for a group with no heading, such as a danger zone set apart. */
  group?: string
  /** Open on the pages under it too, not only at its own address. */
  matchNested?: boolean
}

export interface InnerSidebarGroup {
  title?: string
  rows: (InnerSidebarLink & { isActive: boolean })[]
}

/** The links by group, in the order each group first comes, the one the address is on marked. */
export function innerSidebarGroups(links: InnerSidebarLink[], pathname: string): InnerSidebarGroup[] {
  const groups: InnerSidebarGroup[] = []
  for (const link of links) {
    const isActive = pathname === link.to || (Boolean(link.matchNested) && pathname.startsWith(`${link.to}/`))
    const group = groups.find((each) => each.title === link.group)
    if (group) group.rows.push({ ...link, isActive })
    else groups.push({ title: link.group, rows: [{ ...link, isActive }] })
  }
  return groups
}
