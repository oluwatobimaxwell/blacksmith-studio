import { useMemo } from 'react'
import { LayoutGrid, ListTodo } from 'lucide-react'
import type { RouteTab } from '@blacksmith/common/route-tabs'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'

/** Work's views: the backlog, and the sprints. */
export function useWorkTabs(): RouteTab[] {
  const p = useBuildPath()
  return useMemo(
    () => [
      { label: 'Backlog', icon: ListTodo, href: p.build(Path.Backlog) },
      { label: 'Sprints', icon: LayoutGrid, href: p.build(Path.Sprints) },
    ],
    [p],
  )
}
