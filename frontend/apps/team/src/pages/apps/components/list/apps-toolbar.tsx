import { SearchInput } from '@blacksmith/ui-kit'

interface Props {
  query: string
  onQuery: (query: string) => void
}

/** Beside the Apps title: searching the workspace's apps. */
export function AppsToolbar({ query, onQuery }: Props) {
  return (
    <SearchInput
      size="sm"
      w={{ base: 'full', md: '240px' }}
      placeholder="Search apps"
      aria-label="Search apps"
      value={query}
      onChange={(event) => onQuery(event.target.value)}
      onClear={() => onQuery('')}
    />
  )
}
