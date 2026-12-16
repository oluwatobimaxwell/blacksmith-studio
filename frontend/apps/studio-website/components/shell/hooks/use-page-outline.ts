'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { OUTLINE_SKIP } from '@/lib/page-outline'
import { Path } from '@/lib/paths'
import { useSectionInView } from './use-section-in-view'

export interface OutlineEntry {
  id: string
  title: string
}

/** The fewest sections worth an outline: with one, there is nothing to find. */
const FEWEST = 2

/** The page's sections that have an anchor and a heading, for the rail's "On this page", with the one being read. None
 *  on the home page, whose sidebar lists its sections already. */
export function usePageOutline() {
  const pathname = usePathname()
  const [entries, setEntries] = useState<OutlineEntry[]>([])

  useEffect(() => {
    if (pathname === Path.Home) return setEntries([])
    const found = Array.from(document.querySelectorAll<HTMLElement>(`main section[id]:not([${OUTLINE_SKIP}])`)).flatMap(
      (section) => {
        const title = section.querySelector('h2')?.textContent?.trim().replace(/\.$/, '')
        return title ? [{ id: section.id, title }] : []
      },
    )
    setEntries(found.length >= FEWEST ? found : [])
  }, [pathname])

  const active = useSectionInView(entries.map((entry) => entry.id))
  return { entries, active }
}
