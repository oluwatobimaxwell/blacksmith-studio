import { Link, useMatch } from 'react-router-dom'
import { FolderKanban, LayoutGrid } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { NavItem } from '@blacksmith/ui-kit'
import { NavCount } from '@blacksmith/common/nav-count'
import { tourAnchor } from '@blacksmith/common/tour'
import { ProjectNotifications } from '@blacksmith/common/project-home'
import { SearchRow } from '@/shared/search'
import type { RailEntry } from '@/shared/components/studio-frame'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { sidebarPages } from './project-rail/utils'

/** Down the sidebar under New chat: search and the project's notifications, then its pages, each current while it is
 *  open, with what waits on it, then the workspace's projects and apps. */
export function ProjectPageRows({ projectId, entries }: { projectId: string; entries: readonly RailEntry[] }) {
  const p = useBuildPath()
  const isProjects = Boolean(useMatch(Path.Projects))
  const isApps = Boolean(useMatch({ path: Path.Apps, end: false }))
  return (
    <VStack spacing="2px" align="stretch">
      <SearchRow />
      <ProjectNotifications projectId={projectId} />
      {sidebarPages(entries).map((entry) => (
        <NavItem
          key={entry.key}
          as={Link}
          to={entry.href}
          tone="canvas"
          icon={entry.icon}
          label={entry.shortLabel ?? entry.label}
          aria-label={entry.label}
          isActive={entry.isActive}
          {...tourAnchor(entry.tourId)}
          badge={entry.badge && <NavCount count={entry.badge.count} />}
        />
      ))}
      <NavItem
        as={Link}
        to={p.build(Path.Projects)}
        tone="canvas"
        icon={<FolderKanban size={16} />}
        label="Projects"
        isActive={isProjects}
      />
      <NavItem
        as={Link}
        to={p.build(Path.Apps)}
        tone="canvas"
        icon={<LayoutGrid size={16} />}
        label="Apps"
        isActive={isApps}
      />
    </VStack>
  )
}
