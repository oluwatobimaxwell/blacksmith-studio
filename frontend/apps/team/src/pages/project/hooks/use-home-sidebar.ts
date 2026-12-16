import { useMemo } from 'react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { homeSidebarFacts, homeSidebarGroups, type HomeSection } from '../utils'
import type { useOverview } from './use-overview'

/** The home's inner sidebar: its sections by group, the open one marked, each saying what is going on there. */
export function useHomeSidebar(section: HomeSection, overview: ReturnType<typeof useOverview>) {
  const p = useBuildPath()
  const homeHref = p.build(Path.Project)
  const { health, needs, sprint, pullRequests, environments } = overview
  return useMemo(
    () => homeSidebarGroups(homeHref, section, homeSidebarFacts({ health, needs, sprint, pullRequests, environments })),
    [homeHref, section, health, needs, sprint, pullRequests, environments],
  )
}
