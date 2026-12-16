import { Flex, Grid } from '@chakra-ui/react'
import type { Sprint } from '@blacksmith/api'
import { useSprintDashboard } from '../../hooks'
import { DASHBOARD_PAIR } from '../../utils'
import { AttentionCard } from './attention-card'
import { BurnupCard } from './burnup-card'
import { LatestCard } from './latest-card'
import { SprintGlance } from './sprint-glance'
import { ViewsSection } from './views-section'
import { WorkloadCard } from './workload-card'

interface SprintDashboardProps {
  sprint: Sprint
}

/**
 * The sprint's dashboard:
 *
 *   Pace · Where the work is
 *   Needs attention ········  Who's on what
 *   Burn-up ················  Latest
 *   Views (full width)
 *
 * Narrow, by the page's own width, they stack in that order.
 */
export function SprintDashboard({ sprint }: SprintDashboardProps) {
  const dashboard = useSprintDashboard(sprint)
  return (
    <Flex direction="column" gap="md">
      <SprintGlance sprint={sprint} burnup={dashboard.burnup} stages={dashboard.stages} />
      <Grid sx={DASHBOARD_PAIR} gap="md">
        <AttentionCard items={dashboard.attention} sprintId={sprint.id} />
        <WorkloadCard rows={dashboard.workload} sprintId={sprint.id} />
      </Grid>
      <Grid sx={DASHBOARD_PAIR} gap="md">
        <BurnupCard burnup={dashboard.burnup} />
        <LatestCard sprintId={sprint.id} />
      </Grid>
      <ViewsSection sprintId={sprint.id} />
    </Flex>
  )
}
