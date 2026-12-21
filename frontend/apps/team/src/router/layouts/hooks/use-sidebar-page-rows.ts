import { createElement, useMemo } from 'react'
import { useMatch } from 'react-router-dom'
import { FolderKanban, LayoutGrid } from 'lucide-react'
import type { RailEntry } from '@/shared/components/studio-frame'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { sidebarPages, sidebarRowOf, splitSidebarRows, type SidebarRow } from '../project-layout/project-rail/utils'

/** The sidebar's pages: the project's, then the workspace's projects and apps, the first few shown and the rest under
 *  More. */
export function useSidebarPageRows(entries: readonly RailEntry[]) {
  const p = useBuildPath()
  const isProjects = Boolean(useMatch(Path.Projects))
  const isApps = Boolean(useMatch({ path: Path.Apps, end: false }))
  const projectsHref = p.build(Path.Projects)
  const appsHref = p.build(Path.Apps)
  return useMemo(() => {
    const rows: SidebarRow[] = [
      ...sidebarPages(entries).map(sidebarRowOf),
      {
        key: Path.Projects,
        href: projectsHref,
        icon: createElement(FolderKanban, { size: 16 }),
        label: 'Projects',
        ariaLabel: 'Projects',
        isActive: isProjects,
      },
      {
        key: Path.Apps,
        href: appsHref,
        icon: createElement(LayoutGrid, { size: 16 }),
        label: 'Apps',
        ariaLabel: 'Apps',
        isActive: isApps,
      },
    ]
    return splitSidebarRows(rows)
  }, [entries, projectsHref, appsHref, isProjects, isApps])
}
