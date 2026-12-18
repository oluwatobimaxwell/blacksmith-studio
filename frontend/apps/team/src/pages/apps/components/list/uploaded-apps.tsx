import { VStack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Puzzle } from 'lucide-react'
import { EmptyState, Surface, Text } from '@blacksmith/ui-kit'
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
  /** The upload button, for the empty state; none where this server runs no uploaded apps. */
  upload: ReactNode
}

/** The apps this workspace added, by category; until it adds one, what uploading does. */
export function UploadedApps({ categories, hasApps, query, actions, upload }: Props) {
  if (!hasApps) {
    return (
      <Surface tone="paper" size="xs" py="xl" borderRadius="md" borderStyle="dashed">
        <EmptyState
          size="sm"
          icon={<Puzzle />}
          title="No apps added yet"
          description="Upload an app's .zip bundle to add its tab to the studio. It runs on its own origin, kept apart from Studio."
          action={upload || undefined}
        />
      </Surface>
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
