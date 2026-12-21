import { Link, useMatch } from 'react-router-dom'
import { FolderKanban, LayoutGrid } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { NavItem, Text } from '@blacksmith/ui-kit'
import { tourAnchor } from '@blacksmith/common/tour'
import { SearchRow } from '@/shared/search'
import type { RailEntry } from '@/shared/components/studio-frame'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { sidebarPages } from './project-rail/utils'

/** Down the sidebar under New chat: search, then the project's pages, each current while it is
 *  open, with what waits on it, then the workspace's projects and apps. */
export function ProjectPageRows({ entries }: { entries: readonly RailEntry[] }) {
  const p = useBuildPath()
  const isProjects = Boolean(useMatch(Path.Projects))
  const isApps = Boolean(useMatch({ path: Path.Apps, end: false }))
  return (
    <VStack spacing="2px" align="stretch">
      <SearchRow />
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
          badge={
            entry.badge && (
              <Text as="span" fontSize="12px" color="ink.muted" aria-hidden>
                {entry.badge.count}
              </Text>
            )
          }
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
