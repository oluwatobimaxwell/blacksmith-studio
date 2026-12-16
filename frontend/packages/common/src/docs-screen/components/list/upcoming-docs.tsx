import { VStack } from '@chakra-ui/react'
import { RecordList, Text } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DocRow } from './doc-row'

/** Reading for sprints still to come, together below what is out now.
 *  Each row says which sprint it is for. */
export function UpcomingDocs({ docs }: { docs: ProjectDocument[] }) {
  if (docs.length === 0) return null

  return (
    <VStack align="stretch" spacing="sm" mt="xxl">
      <Text variant="eyebrow" color="ink.faint">
        Upcoming
      </Text>
      <RecordList items={docs} getItemKey={(d) => d.id} renderItem={(doc) => <DocRow doc={doc} />} />
    </VStack>
  )
}
