import { FolderGit2 } from 'lucide-react'
import { Flex } from '@blacksmith/ui-kit'
import { Box } from '@chakra-ui/react'
import type { TaskPrFile } from '@blacksmith/api'
import { CodebaseTree } from '@blacksmith/common/codebase-explorer'
import { useCodeSearch } from '../hooks/use-code-search'
import { SearchBox } from './search/search-box'
import { SearchResults } from './search/search-results'
import { SearchSummaryLine } from './search/search-summary-line'
import { codebaseSourceOf, type StudioBranch } from '../../utils/studio-branch'
import { openFileSource } from '../utils/open-file-source'
import { AppCodeTree } from './app-code-tree'
import { CodeTreeHeading } from './code-tree-heading'

interface Props {
  work: StudioBranch
  /** The workspace whose apps the chat works on. */
  /** The file open, for the tree to mark, and the id of the app it is of; '' for one of the repository's. */
  activePath: string | null
  activeApp: string
  onOpenFile: (path: string, line?: number, app?: string) => void
  /** What the change did to each file it touches. */
  changes: ReadonlyMap<string, TaskPrFile>
  /** Files and folders can be dragged onto the chat. */
  canDrag: boolean
}

/**
 * The Code page's explorer: a search over the ticket's code at its top, held there as the list scrolls, and under it
 * the tree, or what the search found while there is a search. The results can be hidden to look through the files
 * with the search kept. The tree stays drawn under the results, so the folders opened in it stay open. The Studio apps
 * the chat works on follow the repository, each under its name; the search is the repository's alone.
 */
export function CodeExplorer({ work, activePath, activeApp, onOpenFile, changes, canDrag }: Props) {
  const search = useCodeSearch(work.target)
  const hasApps = work.apps.length > 0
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
        {hasApps && <CodeTreeHeading icon={<FolderGit2 size={12} aria-hidden />}>Repository</CodeTreeHeading>}
        <CodebaseTree
          source={codebaseSourceOf(work)}
          activePath={activeApp === '' ? activePath : null}
          onOpenFile={onOpenFile}
          changes={changes}
          canDrag={canDrag}
        />
        {work.apps.map((app) => (
          <AppCodeTree
            key={app.id}
            app={app}
            source={openFileSource(work, app.id)}
            activePath={activeApp === app.id ? activePath : null}
            onOpenFile={(path) => onOpenFile(path, undefined, app.id)}
          />
        ))}
      </Box>
    </Flex>
  )
}
