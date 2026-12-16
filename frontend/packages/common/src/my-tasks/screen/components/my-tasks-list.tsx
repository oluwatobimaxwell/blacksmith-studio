import { ListChecks } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, EmptyState, RecordList } from '@blacksmith/ui-kit'
import type { MyTasksState } from '../../../queries/tasks'
import { MY_TASKS_PAGE_SIZE, type MyTaskListRow } from '../hooks'
import { MyTaskRow } from './my-task-row'

interface Props {
  state: MyTasksState
  rows: MyTaskListRow[]
  total: number
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  isLoading: boolean
  hrefFor: (row: MyTaskListRow) => string
  /** Where the sprints are, where work comes from. */
  sprintsHref: string
}

const EMPTY: Record<MyTasksState, { title: string; description: string }> = {
  open: {
    title: 'Nothing open',
    description: 'Tasks assigned to you show up here until they are done.',
  },
  done: {
    title: 'Nothing finished yet',
    description: 'Tasks you finish show up here, the most recent first.',
  },
}

/** Your tasks a page at a time, the server holding the pages. */
export function MyTasksList({
  state,
  rows,
  total,
  page,
  pageCount,
  onPageChange,
  isLoading,
  hrefFor,
  sprintsHref,
}: Props) {
  return (
    <RecordList
      items={rows}
      getItemKey={(row) => row.task.id}
      renderItem={(row) => <MyTaskRow row={row} to={hrefFor(row)} />}
      isLoading={isLoading}
      page={page}
      pageSize={MY_TASKS_PAGE_SIZE}
      pageCount={pageCount}
      total={total}
      onPageChange={onPageChange}
      emptyState={
        <EmptyState
          icon={<ListChecks />}
          title={EMPTY[state].title}
          description={EMPTY[state].description}
          action={
            <Button as={Link} to={sprintsHref} variant="secondary">
              See the sprints
            </Button>
          }
        />
      }
    />
  )
}
