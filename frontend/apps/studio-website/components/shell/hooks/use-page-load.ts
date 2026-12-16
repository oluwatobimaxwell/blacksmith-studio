'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { pageChangeTarget } from '@/lib/page-change-target'
import { PAGE_LOAD_DONE_MS, PageLoad } from '@/lib/page-load'

/** Where a move to another page has got to: loading from the click on its link until its address changes, then done
 *  for a moment, then idle. */
export function usePageLoad(): PageLoad {
  const pathname = usePathname()
  const [phase, setPhase] = useState(PageLoad.Idle)

  useEffect(() => {
    const start = (event: MouseEvent) => {
      if (pageChangeTarget(event)) setPhase(PageLoad.Loading)
    }
    // Capture, so the click is seen before the router's own handler takes it over.
    document.addEventListener('click', start, true)
    return () => document.removeEventListener('click', start, true)
  }, [])

  useEffect(() => {
    setPhase((current) => (current === PageLoad.Loading ? PageLoad.Done : current))
  }, [pathname])

  useEffect(() => {
    if (phase !== PageLoad.Done) return
    const rest = window.setTimeout(() => setPhase(PageLoad.Idle), PAGE_LOAD_DONE_MS)
    return () => window.clearTimeout(rest)
  }, [phase])

  return phase
}
