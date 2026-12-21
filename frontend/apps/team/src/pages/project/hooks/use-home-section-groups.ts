import { useMemo } from 'react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { homeSectionFacts, homeSectionGroups, type HomeSection } from '../utils'
import type { useOverview } from './use-overview'

/** The home's sections by group, the open one marked, each saying what is going on there. */
export function useHomeSectionGroups(section: HomeSection, overview: ReturnType<typeof useOverview>) {
  const p = useBuildPath()
  const homeHref = p.build(Path.Project)
  const { health, needs, sprint, pullRequests, environments } = overview
  return useMemo(
    () => homeSectionGroups(homeHref, section, homeSectionFacts({ health, needs, sprint, pullRequests, environments })),
    [homeHref, section, health, needs, sprint, pullRequests, environments],
  )
}
