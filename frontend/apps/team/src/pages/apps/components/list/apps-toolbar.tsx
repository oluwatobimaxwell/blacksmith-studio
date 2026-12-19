import { HStack } from '@chakra-ui/react'
import { SearchInput, Text } from '@blacksmith/ui-kit'

interface Props {
  query: string
  onQuery: (query: string) => void
  /** How many apps it shows, as a reader says it, such as "3 apps" or "1 of 3 apps". */
  count: string
}

/** Under the Apps title: searching the workspace's apps, and how many the search shows. */
export function AppsToolbar({ query, onQuery, count }: Props) {
  return (
    <HStack spacing="md" justify="space-between">
      <SearchInput
        size="sm"
        flex={1}
        placeholder="Search apps"
        aria-label="Search apps"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        onClear={() => onQuery('')}
      />
      <Text fontSize="13px" color="ink.muted" flexShrink={0}>
        {count}
      </Text>
    </HStack>
  )
}
