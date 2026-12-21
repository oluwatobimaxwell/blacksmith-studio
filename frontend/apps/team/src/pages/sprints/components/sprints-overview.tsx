import { Flex } from '@chakra-ui/react'
import { LayoutGrid } from 'lucide-react'
import { ShellPage } from '@blacksmith/common/shell-page'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { NewSprintButton } from '@/shared/components/new-sprint-button'
import { WorkHead } from '@/shared/components/work-head'
import { SPRINT_EMPTY_DESCRIPTION } from '@/shared/utils'
import { useSprintsPage } from '../hooks'
import { DraftsSection } from './drafts-section'
import { SprintsTable } from './sprints-table'

/** The project's sprints under Work's head: the drafts still being planned, then the sprints as a table, a tab for
 *  each stage. Before a first sprint, the way to plan one. */
export function SprintsOverview() {
  const { projectId, drafts, isEmpty } = useSprintsPage()
  return (
    <ShellPage isEmpty={isEmpty} header={<WorkHead actions={!isEmpty && <NewSprintButton />} />}>
      {isEmpty ? (
        <PageEmpty
          icon={<LayoutGrid />}
          title="No sprints yet"
          description={SPRINT_EMPTY_DESCRIPTION}
          action={<NewSprintButton isPrimary label="Plan your first sprint" />}
        />
      ) : (
        <Flex direction="column" gap="lg">
          <DraftsSection drafts={drafts} />
          <SprintsTable projectId={projectId} />
        </Flex>
      )}
    </ShellPage>
  )
}
