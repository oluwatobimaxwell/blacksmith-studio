import { Eye, EyeOff } from 'lucide-react'
import { Button, Flex, Text } from '@blacksmith/ui-kit'
import type { CodeSearch } from '../../hooks/use-code-search'
import { searchPlace } from '../../utils/search-summary'

interface Props {
  search: CodeSearch
  /** The ticket's branch, named when it was the one searched. */
  branch: string
}

/** Under the search box while there is a search: what was found and where, the machine's copy of the branch while one
 *  is running, and hiding the results to look through the files, or showing them again. */
export function SearchSummaryLine({ search, branch }: Props) {
  const { found, summary } = search
  const place = found ? searchPlace(found.scope, branch) : null
  return (
    <Flex align="center" gap="xs" px="xs" minH="22px">
      <Text fontSize="11px" color="ink.faint" noOfLines={1} flex={1} minW={0}>
        {found && summary ? (
          <>
            {summary}
            {' · '}
            {place && (
              <>
                {place.branch && (
                  <Text as="span" fontFamily="mono" fontSize="inherit" color="ink.muted">
                    {place.branch}
                  </Text>
                )}
                {place.text}
              </>
            )}
          </>
        ) : (
          'Searching…'
        )}
      </Text>
      <Button
        size="xs"
        variant="subtle"
        flexShrink={0}
        h="22px"
        px="xs"
        fontSize="11px"
        iconSpacing="4px"
        aria-label={search.showsResults ? 'Hide results' : 'Show results'}
        leftIcon={search.showsResults ? <EyeOff size={12} aria-hidden /> : <Eye size={12} aria-hidden />}
        onClick={search.toggleResults}
      >
        {search.showsResults ? 'Hide' : 'Show'}
      </Button>
    </Flex>
  )
}
