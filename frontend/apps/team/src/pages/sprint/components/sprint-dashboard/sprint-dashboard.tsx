import { Flex, Grid } from '@chakra-ui/react'
import type { Sprint } from '@blacksmith/api'
import { PAGE_WITH_FACTS } from '@/shared/utils'
import { useSprintDashboard } from '../../hooks'
import { AttentionGroup } from './attention-group'
import { BurnupGroup } from './burnup-group'
import { LatestGroup } from './latest-group'
import { SprintDashboardFacts } from './sprint-dashboard-facts'
import { ViewsSection } from './views-section'
import { WorkloadGroup } from './workload-group'

interface SprintDashboardProps {
  sprint: Sprint
}

/** The sprint's dashboard, as Home lays a page out: what needs attention, who is on what, the burn-up, the latest and
 *  the views drawn for it, a folding group each; beside them, its pace and where its work is. Narrow, the facts come
 *  under the lists. */
export function SprintDashboard({ sprint }: SprintDashboardProps) {
  const dashboard = useSprintDashboard(sprint)
  return (
    <Grid sx={PAGE_WITH_FACTS} columnGap="xxl" rowGap="xl" alignItems="start">
      <Flex direction="column" gap="xl" minW={0}>
        <AttentionGroup items={dashboard.attention} sprintId={sprint.id} />
        <WorkloadGroup rows={dashboard.workload} sprintId={sprint.id} />
        <BurnupGroup burnup={dashboard.burnup} />
        <LatestGroup sprintId={sprint.id} />
        <ViewsSection sprintId={sprint.id} />
      </Flex>
      <SprintDashboardFacts sprint={sprint} burnup={dashboard.burnup} stages={dashboard.stages} />
    </Grid>
  )
}
