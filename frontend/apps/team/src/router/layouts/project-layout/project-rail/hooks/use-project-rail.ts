import { createElement, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useStudioHref } from '@/features/studio-panel'
import { isRailActive, type RailEntry } from '@/shared/components/studio-frame'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { StudioRailIcon } from '../components/studio-rail-icon'
import { usePrimaryNavBadges } from './use-primary-nav-badges'
import { useStudioStanding } from './use-studio-standing'
import { useProjectStanding } from '@/pages/project'
import { useCurrentProject } from '@/shared/hooks'
import { PROJECT_RAIL_PAGES, railBadgeOf } from '../utils'

/** The project's pages for the sidebar: each with its address, whether it is open, and what is waiting on it, the
 *  overview with how the project stands while it wants a look; the studio as the agent's face, with how its chats stand,
 *  going to the person's last chat there. */
export function useProjectRail(projectId: string): RailEntry[] {
  const { pathname } = useLocation()
  const p = useBuildPath()
  const badges = usePrimaryNavBadges(projectId)
  const studio = useStudioStanding(projectId)
  const studioHref = useStudioHref(projectId)
  const standing = useProjectStanding()
  const isFlow = useCurrentProject().project?.is_flow === true
  return useMemo(() => {
    const pages = PROJECT_RAIL_PAGES
    return pages.map((page, index) => {
      const at = p.build(isFlow && page.onFlow ? page.onFlow : page.path)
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
        isHidden: page.isHidden,
        ...railBadgeOf(page.label, badges[page.path]),
        ...(page.path === Path.ProjectOverview &&
          standing && { alert: standing, label: `${page.label}, ${standing.text}` }),
        ...(isStudio && studio.text && { label: `${page.label}, ${studio.text}` }),
      }
    })
  }, [p, pathname, badges, studio, studioHref, standing, isFlow])
}
