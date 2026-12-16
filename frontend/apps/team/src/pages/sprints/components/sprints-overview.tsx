import { Box, Flex } from '@chakra-ui/react'
import { LayoutGrid } from 'lucide-react'
import { Page } from '@blacksmith/ui-kit'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { NewSprintButton } from '@/shared/components/new-sprint-button'
import { SPRINT_EMPTY_DESCRIPTION } from '@/shared/utils'
import { useSprintsPage } from '../hooks'
import { DraftsSection } from './drafts-section'
import { SprintsTable } from './sprints-table'

/** The project's sprints as a table, a tab for each stage, wherever the work is open. Before a first sprint, the way
 *  to plan one. */
export function SprintsOverview() {
  const { projectId, drafts, isEmpty } = useSprintsPage()
  return (
    <Page size="xl" isEmpty={isEmpty}>
      {isEmpty ? (
        <PageEmpty
          icon={<LayoutGrid />}
          title="No sprints yet"
          description={SPRINT_EMPTY_DESCRIPTION}
          action={<NewSprintButton isPrimary label="Plan your first sprint" />}
        />
      ) : (
        <Flex direction="column" gap="lg">
          {/* The sidebar beside it lists the drafts and starts a new sprint; on a phone, where it folds away, the page does. */}
          <Flex display={{ base: 'flex', md: 'none' }} direction="column" gap="md">
            <Box alignSelf="flex-end">
              <NewSprintButton />
            </Box>
            <DraftsSection drafts={drafts} />
          </Flex>
          <SprintsTable projectId={projectId} />
        </Flex>
      )}
    </Page>
  )
}
