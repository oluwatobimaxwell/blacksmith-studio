import type { ReactNode } from 'react'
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
import { REPOSITORY } from '../utils/codebase-choices'
import { useCodebaseChoice } from '../hooks/use-codebase-choice'
import { PaneSwitcher } from '../../components/pane-switcher'

interface Props {
  work: StudioBranch
  /** The file open, for the tree to mark, and the id of the app it is of; '' for one of the repository's. */
  activePath: string | null
  activeApp: string
  onOpenFile: (path: string, line?: number, app?: string) => void
  /** What the change did to each file it touches. */
  changes: ReadonlyMap<string, TaskPrFile>
  /** Files and folders can be dragged onto the chat. */
  canDrag: boolean
  /** Above the codebase switcher, held with the search: the branch read, when there is a choice. */
  top?: ReactNode
}

/**
 * The Code page's explorer: a search over the ticket's code at its top, held there as the list scrolls, and under it
 * the tree, or what the search found while there is a search. The results can be hidden to look through the files
 * with the search kept. The tree stays drawn under the results, so the folders opened in it stay open. When the chat
 * works on Studio apps or could, a switcher at the top picks the codebase shown: the repository, searchable, or one
 * app.
 */
export function CodeExplorer({ work, activePath, activeApp, onOpenFile, changes, canDrag, top }: Props) {
  const search = useCodeSearch(work.target)
  const codebase = useCodebaseChoice(work, activeApp)
  const shown = codebase.shown
  const inRepository = shown === REPOSITORY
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
        {top}
        {codebase.hasChoices && codebase.current && (
          <PaneSwitcher
            items={codebase.items}
            current={codebase.current}
            onChoose={codebase.choose}
            name="Codebase"
            listLabel="Codebases"
          />
        )}
        {inRepository && <SearchBox search={search} />}
        {inRepository && search.isActive && <SearchSummaryLine search={search} branch={work.branch} />}
      </Flex>
      {inRepository && search.showsResults && <SearchResults search={search} onOpen={onOpenFile} />}
      <Box display={inRepository && search.showsResults ? 'none' : 'block'}>
        {inRepository ? (
          <CodebaseTree
            source={codebaseSourceOf(work)}
            activePath={activeApp === REPOSITORY ? activePath : null}
            onOpenFile={onOpenFile}
            changes={changes}
            canDrag={canDrag}
          />
        ) : (
          <CodebaseTree
            key={shown}
            source={openFileSource(work, shown)}
            activePath={activeApp === shown ? activePath : null}
            onOpenFile={(path) => onOpenFile(path, undefined, shown)}
          />
        )}
      </Box>
    </Flex>
  )
}
