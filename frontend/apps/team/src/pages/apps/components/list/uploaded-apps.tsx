import { VStack } from '@chakra-ui/react'
import { Puzzle } from 'lucide-react'
import { EmptyState, Text } from '@blacksmith/ui-kit'
import type { AppActions } from '../../hooks'
import type { AppCategory } from '../../utils'
import { AppCategoryGroup } from './app-category-group'

interface Props {
  /** The apps the search finds, by category. */
  categories: readonly AppCategory[]
  /** Whether the workspace has any app, found by the search or not. */
  hasApps: boolean
  query: string
  actions: AppActions
}

/** The apps this workspace added, by category; until it adds one, what adding one does. */
export function UploadedApps({ categories, hasApps, query, actions }: Props) {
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
  if (categories.length === 0) {
    return <Text variant="muted">No apps match "{query.trim()}".</Text>
  }
  return (
    <VStack align="stretch" spacing="xl">
      {categories.map((category) => (
        <AppCategoryGroup key={category.title} category={category} actions={actions} />
      ))}
    </VStack>
  )
}
