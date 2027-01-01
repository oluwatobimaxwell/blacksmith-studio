import { Heading, ListRow, Text, VStack } from '@blacksmith/apps-ui'
import { Path } from '../../router/paths'

export function NotFoundPage() {
  return (
    <VStack align="stretch" spacing="sm" p="lg">
      <Heading size="md">This page is not here</Heading>
      <ListRow to={Path.Tickets}>
        <Text>Back to the open tickets</Text>
      </ListRow>
    </VStack>
  )
}
