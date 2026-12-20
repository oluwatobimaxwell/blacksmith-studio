import { Box, SimpleGrid } from '@chakra-ui/react'
import type { StudioLauncherItem } from '../../../hooks/use-studio-tabs'
import { LauncherHeading } from './launcher-heading'
import { LauncherNewAppButton } from './launcher-new-app-button'
import { LauncherPageLink } from './launcher-page-link'

interface Props {
  apps: readonly StudioLauncherItem[]
  columns: number
  /** After one opens, such as closing the "+" menu. */
  onPicked?: () => void
  /** Opens the form for a new app, for those who may make one; none for others. */
  onNewApp?: () => void
}

/** The workspace's apps, under a line of their own after what Studio comes with, with a new one made from its heading
 *  by those who build them. Nothing when there is neither. */
export function LauncherAppsSection({ apps, columns, onPicked, onNewApp }: Props) {
  if (apps.length === 0 && !onNewApp) return null
  return (
    <Box as="section" aria-label="Apps" pt="sm" borderTopWidth="1px" borderColor="border.subtle">
      <LauncherHeading action={onNewApp && <LauncherNewAppButton onNewApp={onNewApp} />}>Apps</LauncherHeading>
      <SimpleGrid columns={columns} spacingX="2px">
        {apps.map((app) => (
          <LauncherPageLink key={app.value} item={app} onPicked={onPicked} />
        ))}
      </SimpleGrid>
    </Box>
  )
}
