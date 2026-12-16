import { Flex } from '@blacksmith/ui-kit'
import { sprintPace, type SprintBurnup } from '@/shared/utils'
import { PaceBar } from './pace-bar'

interface Props {
  burnup: SprintBurnup
  /** The colour the work bar is drawn in: how the sprint stands. */
  tone: 'success' | 'warning' | 'danger'
}

/** How far through the sprint is in its days against how far in its work, two bars one over the other: work lagging
 *  time is a sprint falling behind, readable from its first day. */
export function SprintPaceBars({ burnup, tone }: Props) {
  const pace = sprintPace(burnup)
  return (
    <Flex
      direction="column"
      gap="sm"
      role="img"
      aria-label={`${Math.round(pace.time * 100)}% of the sprint's days gone, ${Math.round(pace.done * 100)}% of its work done`}
    >
      <PaceBar label="Time" share={pace.time} color="ink.faint" />
      <PaceBar label="Work" share={pace.done} color={tone} />
    </Flex>
  )
}
