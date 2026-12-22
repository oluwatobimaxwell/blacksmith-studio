import { Flex } from '@chakra-ui/react'
import { LayoutGrid } from 'lucide-react'
import { RecordList } from '@blacksmith/ui-kit'
import { ShellPage } from '@blacksmith/common/shell-page'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { NewSprintButton } from '@/shared/components/new-sprint-button'
import { WorkHead } from '@/shared/components/work-head'
import { SPRINT_EMPTY_DESCRIPTION } from '@/shared/utils'
import { useSprintsPage } from '../hooks'
import { SprintGroupList } from './sprint-group-list'

/** The project's sprints under Work's head, one list in groups by where each stands: the one running first, what is
 *  over folded at the end. Before a first sprint, the way to plan one. */
export function SprintsOverview() {
  const { groups, isLoading, isEmpty } = useSprintsPage()
  return (
    <ShellPage
      isEmpty={isEmpty}
      header={<WorkHead actions={!isEmpty && <NewSprintButton look="main" label="New sprint" />} />}
    >
      {isEmpty ? (
        <PageEmpty
          icon={<LayoutGrid />}
          title="No sprints yet"
          description={SPRINT_EMPTY_DESCRIPTION}
          action={<NewSprintButton look="callout" label="Plan your first sprint" />}
        />
      ) : isLoading ? (
        <RecordList items={[]} renderItem={() => null} isLoading skeletonRows={4} isOnPage />
      ) : (
        <Flex direction="column" gap="lg">
          {groups.map((group) => (
            <SprintGroupList key={group.label} group={group} />
          ))}
        </Flex>
      )}
    </ShellPage>
  )
}
