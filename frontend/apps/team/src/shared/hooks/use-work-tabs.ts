import { useMemo } from 'react'
import type { PageTab } from '@blacksmith/common/route-tabs'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@blacksmith/common/hooks'

/** Work's views: the backlog and the sprints, or on a Flow project its board alone, which needs no tabs. */
export function useWorkTabs(): PageTab[] {
  const p = useBuildPath()
  const isFlow = useCurrentProject().project?.is_flow === true
  return useMemo(
    () =>
      isFlow
        ? []
        : [
            { label: 'Backlog', href: p.build(Path.Backlog) },
            { label: 'Sprints', href: p.build(Path.Sprints) },
          ],
    [p, isFlow],
  )
}
