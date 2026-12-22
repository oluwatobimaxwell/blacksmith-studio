import { Box, HStack } from '@chakra-ui/react'
import { SearchInput } from '@blacksmith/ui-kit'
import { ShellPageHead } from '@blacksmith/common/shell-page'
import { PROJECTS_PAGE_TABS, type ProjectsTab } from '../utils'
import { NewProjectButton } from './new-project-button'

interface Props {
  tab: ProjectsTab
  onTabChange: (tab: ProjectsTab) => void
  search: string
  onSearchChange: (search: string) => void
  /** Starts a project; none for someone who may not. */
  onNewProject?: () => void
}

/** The Projects page's head: its title, then Active and Archived as tabs, with the search and a new project on their
 *  row. */
export function ProjectsHead({ tab, onTabChange, search, onSearchChange, onNewProject }: Props) {
  return (
    <ShellPageHead
      title="Projects"
      tabs={PROJECTS_PAGE_TABS}
      tabsLabel="Which projects to show"
      activeTab={tab}
      onTabChange={(value) => onTabChange(value as ProjectsTab)}
      actions={
        <HStack spacing="xs">
          <Box w={{ base: '160px', sm: '220px' }}>
            <SearchInput
              size="sm"
              placeholder="Search projects"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              onClear={() => onSearchChange('')}
            />
          </Box>
          {onNewProject && <NewProjectButton onClick={onNewProject} isSmall />}
        </HStack>
      }
    />
  )
}
