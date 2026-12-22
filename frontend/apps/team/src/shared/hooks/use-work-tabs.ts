import { useMemo } from 'react'
import type { PageTab } from '@blacksmith/common/route-tabs'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'

/** Work's views: the backlog, and the sprints. */
export function useWorkTabs(): PageTab[] {
  const p = useBuildPath()
  return useMemo(
    () => [
      { label: 'Backlog', href: p.build(Path.Backlog) },
      { label: 'Sprints', href: p.build(Path.Sprints) },
    ],
    [p],
  )
}
