import { SearchX, TriangleAlert } from 'lucide-react'
import { Flex, Skeleton, Text } from '@blacksmith/ui-kit'
import type { CodeSearch } from '../../hooks/use-code-search'
import { SearchFileGroup } from './search-file-group'
import { SearchNote } from './search-note'

interface Props {
  search: CodeSearch
  onOpen: (path: string, line?: number) => void
}

/** What the explorer's search found, in place of the tree: the matches by file, or why there are none. */
export function SearchResults({ search, onOpen }: Props) {
  const { found, errorMessage } = search
  if (errorMessage) return <SearchNote icon={<TriangleAlert size={16} aria-hidden />} text={errorMessage} />
  if (!found) {
    return (
      <Flex direction="column" gap="sm" px="sm" py="xs">
        <Skeleton h="13px" w="70%" borderRadius="sm" />
        <Skeleton h="13px" w="55%" borderRadius="sm" />
        <Skeleton h="13px" w="62%" borderRadius="sm" />
      </Flex>
    )
  }
  if (found.files.length === 0)
    return <SearchNote icon={<SearchX size={16} aria-hidden />} text={`No line holds "${found.query}".`} />
  return (
    <>
      {found.files.map((file) => (
        <SearchFileGroup
          key={file.path}
          file={file}
          query={found.query}
          matchCase={search.matchCase}
          regex={search.regex}
          onOpen={onOpen}
        />
      ))}
      {found.truncated && (
        <Text fontSize="11.5px" color="ink.faint" px="sm" py="sm">
          Only the first matches are listed. Search for something more specific to see the rest.
        </Text>
      )}
    </>
  )
}
