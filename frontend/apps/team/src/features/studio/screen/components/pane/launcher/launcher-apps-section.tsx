import { Box, SimpleGrid } from '@chakra-ui/react'
import type { StudioLauncherItem } from '../../../hooks/use-studio-tabs'
import { LauncherHeading } from './launcher-heading'
import { LauncherPageLink } from './launcher-page-link'

interface Props {
  apps: readonly StudioLauncherItem[]
  columns: number
  /** After one opens, such as closing the "+" menu. */
  onPicked?: () => void
}

/** The workspace's apps, under a line of their own after what Studio comes with. */
export function LauncherAppsSection({ apps, columns, onPicked }: Props) {
  return (
    <Box as="section" aria-label="Apps" pt="sm" borderTopWidth="1px" borderColor="border.subtle">
      <LauncherHeading>Apps</LauncherHeading>
      <SimpleGrid columns={columns} spacingX="2px">
        {apps.map((app) => (
          <LauncherPageLink key={app.value} item={app} onPicked={onPicked} />
        ))}
      </SimpleGrid>
    </Box>
  )
}
