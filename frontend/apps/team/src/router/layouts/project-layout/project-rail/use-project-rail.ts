import { createElement, useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useStudioHref } from '@/features/studio-panel'
import { isRailActive, type RailEntry } from '@/shared/components/studio-frame'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { StudioRailIcon } from './studio-rail-icon'
import { usePrimaryNavBadges } from './use-primary-nav-badges'
import { useStudioStanding } from './use-studio-standing'
import { preloadRailSidebars, PROJECT_RAIL_PAGES, railBadgeOf } from './utils'

/** The project rail's entries: each page with its address, whether it is open, what is waiting on it, and its inner
 *  sidebar, every one of them fetched once the rail is up; the studio as the agent's face, with how its chats stand,
 *  going to the person's last chat there. */
export function useProjectRail(projectId: string): RailEntry[] {
  const { pathname } = useLocation()
  const p = useBuildPath()
  const badges = usePrimaryNavBadges(projectId)
  const studio = useStudioStanding(projectId)
  const studioHref = useStudioHref(projectId)
  useEffect(() => {
    const idle = window.requestIdleCallback?.(preloadRailSidebars) ?? window.setTimeout(preloadRailSidebars, 1)
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(idle)
  }, [])
  return useMemo(() => {
    const pages = PROJECT_RAIL_PAGES
    return pages.map((page, index) => {
      const at = p.build(page.path)
      const isStudio = page.path === Path.ProjectStudio
      const href = isStudio ? studioHref : at
      return {
        key: page.path,
        icon: isStudio ? createElement(StudioRailIcon, { standing: studio }) : page.icon,
        shortLabel: page.shortLabel ?? page.label,
        href,
        isActive:
          isRailActive(pathname, at, page.exact) ||
          (page.alsoOn ?? []).some((path) => isRailActive(pathname, p.build(path))),
        startsSection: index > 0 && pages[index - 1]?.section !== page.section,
        atFoot: page.section === 'foot',
        tourId: page.tourId,
        sidebar: page.sidebar,
        isHidden: page.isHidden,
        ...railBadgeOf(page.label, badges[page.path]),
        ...(isStudio && studio.text && { label: `${page.label}, ${studio.text}` }),
      }
    })
  }, [p, pathname, badges, studio, studioHref])
}
