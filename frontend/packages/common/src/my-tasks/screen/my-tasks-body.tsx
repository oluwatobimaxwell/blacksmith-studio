import { Flex } from '@blacksmith/ui-kit'
import { MyTasksFilters, MyTasksList, MyTasksStateTabs, MyTasksToolbar } from './components'
import type { MyTasksPageView } from './hooks'

/** The bar of which tasks and what narrows them, then the list: the same on the page and in a panel. */
export function MyTasksBody({ view }: { view: MyTasksPageView }) {
  return (
    <Flex direction="column" gap="lg">
      <MyTasksToolbar
        tabs={<MyTasksStateTabs value={view.state} onChange={view.setState} />}
        filters={
          <MyTasksFilters
            state={view.state}
            sprints={view.sprints}
            sprintId={view.sprintId}
            onSprintChange={view.setSprint}
            status={view.status}
            onStatusChange={view.setStatus}
          />
        }
      />
      <MyTasksList
        state={view.state}
        rows={view.rows}
        total={view.total}
        page={view.page}
        pageCount={view.pageCount}
        onPageChange={view.setPage}
        isLoading={view.isLoading}
        hrefFor={view.hrefFor}
        sprintsHref={view.sprintsHref}
      />
    </Flex>
  )
}
