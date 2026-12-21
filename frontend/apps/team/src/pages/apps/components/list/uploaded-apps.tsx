import { SimpleGrid } from '@chakra-ui/react'
import { Puzzle } from 'lucide-react'
import { EmptyState, Text } from '@blacksmith/ui-kit'
import type { AppActions } from '../../hooks'
import type { CategorisedApp } from '../../utils'
import { UploadedAppCard } from './uploaded-app-card'

interface Props {
  /** The apps the search finds, category by category. */
  apps: readonly CategorisedApp[]
  /** Whether the workspace has any app, found by the search or not. */
  hasApps: boolean
  query: string
  actions: AppActions
}

/** The apps this workspace added, two to a row as cards, category by category; until it adds one, what adding one
 *  does. */
export function UploadedApps({ apps, hasApps, query, actions }: Props) {
  if (!hasApps) {
    return (
      <EmptyState
        icon={<Puzzle />}
        title="No apps yet"
        description="Add an app from its .zip bundle. Its tab opens beside a chat, kept apart from Studio."
        pt="xxxl"
      />
    )
  }
  if (apps.length === 0) {
    return <Text variant="muted">No apps match "{query.trim()}".</Text>
  }
  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} spacing="md">
      {apps.map(({ app, category }) => (
        <UploadedAppCard key={app.key} app={app} category={category} actions={actions} />
      ))}
    </SimpleGrid>
  )
}
