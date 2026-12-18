import { SimpleGrid, VStack } from '@chakra-ui/react'
import { Heading } from '@blacksmith/ui-kit'
import type { AppActions } from '../../hooks'
import type { AppCategory } from '../../utils'
import { UploadedAppRow } from './uploaded-app-row'

/** One category of the workspace's apps: its name over its apps, two to a row on a wide page. */
export function AppCategoryGroup({ category, actions }: { category: AppCategory; actions: AppActions }) {
  return (
    <VStack as="section" align="stretch" spacing="sm">
      <Heading size="sm">{category.title}</Heading>
      <SimpleGrid columns={{ base: 1, md: 2 }} spacingX="xxl" spacingY="xs">
        {category.apps.map((app) => (
          <UploadedAppRow key={app.key} app={app} actions={actions} />
        ))}
      </SimpleGrid>
    </VStack>
  )
}
