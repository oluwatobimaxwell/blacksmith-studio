import { useMemo } from 'react'
import { LayoutGrid } from 'lucide-react'
import { Badge, DataTable, EmptyState, Flex, Surface, Tab, TabList, Tabs } from '@blacksmith/ui-kit'
import { useSprintsTable } from '../../hooks'
import { SPRINT_TABS } from '../../utils'
import { sprintColumns } from './sprint-columns'

/** The project's sprints as a table, a tab for each stage with how many it holds: what each is, where it stands, when
 *  it runs, how far along, what blocks it and who is on it. A row opens its sprint. */
export function SprintsTable({ projectId }: { projectId: string }) {
  const table = useSprintsTable(projectId)
  const columns = useMemo(() => sprintColumns(), [])
  const empty = SPRINT_TABS.find((each) => each.value === table.tab)?.empty
  return (
    <Flex direction="column" gap="md">
      <Tabs
        index={SPRINT_TABS.findIndex((each) => each.value === table.tab)}
        onChange={(index) => table.setTab(SPRINT_TABS[index]!.value)}
      >
        <TabList aria-label="Sprints by stage">
          {SPRINT_TABS.map((each) => (
            <Tab key={each.value} gap="6px">
              {each.icon}
              {each.label}
              {(table.counts?.[each.value] ?? 0) > 0 && (
                <Badge intent="neutral" size="sm">
                  {table.counts?.[each.value]}
                </Badge>
              )}
            </Tab>
          ))}
        </TabList>
      </Tabs>
      <Surface p={0} borderRadius="xl" overflow="hidden">
        <DataTable
          columns={columns}
          data={table.sprints}
          getRowKey={(sprint) => sprint.id}
          onRowClick={table.open}
          isLoading={table.isLoading}
          skeletonRows={4}
          emptyState={<EmptyState icon={<LayoutGrid />} title="No sprints here" description={empty} />}
        />
      </Surface>
    </Flex>
  )
}
