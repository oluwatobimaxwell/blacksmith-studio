import { Flex } from '@blacksmith/ui-kit'
import { Box } from '@chakra-ui/react'
import type { TaskPrFile } from '@blacksmith/api'
import { CodebaseTree } from '@blacksmith/common/codebase-explorer'
import { useCodeSearch } from '../hooks/use-code-search'
import { SearchBox } from './search/search-box'
import { SearchResults } from './search/search-results'
import { SearchSummaryLine } from './search/search-summary-line'
import { codebaseSourceOf, type StudioBranch } from '../../utils/studio-branch'

interface Props {
  work: StudioBranch
  /** The file open, for the tree to mark. */
  activePath: string | null
  onOpenFile: (path: string, line?: number) => void
  /** What the change did to each file it touches. */
  changes: ReadonlyMap<string, TaskPrFile>
  /** Files and folders can be dragged onto the chat. */
  canDrag: boolean
}

/**
 * The Code page's explorer: a search over the ticket's code at its top, held there as the list scrolls, and under it
 * the tree, or what the search found while there is a search. The results can be hidden to look through the files
 * with the search kept. The tree stays drawn under the results, so the folders opened in it stay open.
 */
export function CodeExplorer({ work, activePath, onOpenFile, changes, canDrag }: Props) {
  const search = useCodeSearch(work.target)
  return (
    <Flex direction="column">
      <Flex
        direction="column"
        gap="xs"
        position="sticky"
        top="-8px"
        mt="-8px"
        pt="sm"
        pb="sm"
        px="xs"
        zIndex={1}
        bg="surface.canvas"
      >
        <SearchBox search={search} />
        {search.isActive && <SearchSummaryLine search={search} branch={work.branch} />}
      </Flex>
      {search.showsResults && <SearchResults search={search} onOpen={onOpenFile} />}
      <Box display={search.showsResults ? 'none' : 'block'}>
        <CodebaseTree
          source={codebaseSourceOf(work)}
          activePath={activePath}
          onOpenFile={onOpenFile}
          changes={changes}
          canDrag={canDrag}
        />
      </Box>
    </Flex>
  )
}
