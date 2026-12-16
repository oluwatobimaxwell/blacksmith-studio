import { useState } from 'react'
import { Flex } from '@chakra-ui/react'
import { Alert, EmptyState, Pagination, RecordList, Text } from '@blacksmith/ui-kit'
import { CalendarRange } from 'lucide-react'
import { useProjectSprints } from '@/api/hooks/organizations'
import { SprintDrawer } from './sprint-drawer'
import { SprintRow } from './sprint-row'

const PAGE_SIZE = 10

interface Props {
  orgId: string
  projectId: string
}

/**
 * Every sprint the project has run, newest first.
 *
 * Each row carries its own board, counted by the database beside the
 * row — so the list says the same thing on page four as on page one.
 * Opening one reads its brief, which is the sprint written out in
 * full and no use to a row.
 */
export function ProjectSprints({ orgId, projectId }: Props) {
  const [page, setPage] = useState(1)
  const [openSprintId, setOpenSprintId] = useState<string | null>(null)
  const sprints = useProjectSprints(orgId, projectId, {
    page,
    pageSize: PAGE_SIZE,
  })

  if (sprints.errorMessage) {
    return (
      <Alert intent="danger" title="Couldn't load the sprints">
        {sprints.errorMessage}
      </Alert>
    )
  }

  return (
    <Flex direction="column" gap="md">
      {sprints.total > 0 && (
        <Text fontSize="12px" color="ink.muted">
          {sprints.total} {sprints.total === 1 ? 'sprint' : 'sprints'}
        </Text>
      )}

      <RecordList
        items={sprints.sprints}
        getItemKey={(sprint) => sprint.id}
        isLoading={sprints.isLoading}
        skeletonRows={4}
        renderItem={(sprint) => <SprintRow sprint={sprint} onOpen={() => setOpenSprintId(sprint.id)} />}
        emptyState={
          <EmptyState
            icon={<CalendarRange size={20} />}
            title="No sprints yet"
            description="Sprints appear here once the project plans its first one."
          />
        }
      />

      <SprintDrawer orgId={orgId} projectId={projectId} sprintId={openSprintId} onClose={() => setOpenSprintId(null)} />

      {sprints.pageCount > 1 && (
        <Flex justify="flex-end">
          <Pagination currentPage={page} totalPages={sprints.pageCount} onPageChange={setPage} />
        </Flex>
      )}
    </Flex>
  )
}
