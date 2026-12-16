'use client'

import { usePathname } from 'next/navigation'
import { HomeSection, Path } from '@/lib/paths'
import { useSectionInView } from './use-section-in-view'

const HOME_SECTIONS: string[] = Object.values(HomeSection)

/** Which home page section is being read, so the sidebar can mark it. None above the first, and off the home page. */
export function useActiveSection(): HomeSection | undefined {
  const isHome = usePathname() === Path.Home
  return useSectionInView(isHome ? HOME_SECTIONS : []) as HomeSection | undefined
}
