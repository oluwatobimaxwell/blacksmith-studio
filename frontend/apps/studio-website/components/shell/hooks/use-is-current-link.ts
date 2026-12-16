'use client'

import { usePathname } from 'next/navigation'
import type { NavLink } from '@/lib/nav'
import { HomeSection, Path } from '@/lib/paths'

/** Whether a sidebar link is where the reader is: its page or a page under it, or its home page section while that is
 *  read. */
export function useIsCurrentLink(activeSection: HomeSection | undefined) {
  const pathname = usePathname()
  return (link: NavLink) => {
    if (link.href === Path.Home) return pathname === Path.Home && !activeSection
    if (pathname === link.href || pathname.startsWith(`${link.href}/`)) return true
    return link.section !== undefined && link.section === activeSection
  }
}
