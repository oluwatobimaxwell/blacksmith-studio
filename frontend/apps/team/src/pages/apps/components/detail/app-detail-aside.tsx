import { VStack } from '@chakra-ui/react'
import type { AppDetail } from '../../utils'
import { AppFactsCard } from './app-facts-card'
import { AppLinksCard } from './app-links-card'
import { AppWorkspaceCard } from './app-workspace-card'

/** The side of an app's page: its details, how it stands in this workspace, and its maker's links. */
export function AppDetailAside({ app }: { app: AppDetail }) {
  return (
    <VStack as="aside" align="stretch" spacing="md" flex="1 1 280px" minW="260px">
      <AppFactsCard title="Details" facts={app.facts} />
      <AppWorkspaceCard workspace={app.workspace} />
      {app.links.length > 0 && <AppLinksCard links={app.links} />}
    </VStack>
  )
}
