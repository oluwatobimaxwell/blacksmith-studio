import { VStack } from '@chakra-ui/react'
import type { Sprint } from '@blacksmith/api'
import { getSprintStatus, stageTotals, type SprintBurnup, type StatusShare } from '@/shared/utils'
import { Signal } from '@/shared/components/signal'
import { SprintPaceBars, StageBar } from '@/shared/components/sprint-glance'
import { paceTone } from '../../utils'

interface Props {
  sprint: Sprint
  burnup: SprintBurnup
  stages: StatusShare[]
}

/** The facts column beside the dashboard's lists: the sprint's days against its work, and its work by stage. Its days
 *  are in the page's head, so they are not said again here. */
export function SprintDashboardFacts({ sprint, burnup, stages }: Props) {
  const { done, total } = stageTotals(stages)
  return (
    <VStack as="section" aria-label="How the sprint stands" align="stretch" spacing="lg" minW={0}>
      <Signal label="Pace" isOnPage>
        <SprintPaceBars burnup={burnup} tone={paceTone(getSprintStatus(sprint))} />
      </Signal>
      <Signal label="Where the work is" meta={total ? `${done} of ${total} done` : undefined} isOnPage>
        <StageBar stages={stages} />
      </Signal>
    </VStack>
  )
}
