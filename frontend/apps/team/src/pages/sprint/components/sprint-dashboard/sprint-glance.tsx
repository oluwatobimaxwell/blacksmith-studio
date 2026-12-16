import { Grid } from '@chakra-ui/react'
import { Surface } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { getSprintStatus, type SprintBurnup, type StatusShare } from '@/shared/utils'
import { SprintPaceBars, StageBar } from '@/shared/components/sprint-glance'
import { DASHBOARD_GLANCE, paceTone } from '../../utils'
import { GlanceSignal } from './glance-signal'

interface Props {
  sprint: Sprint
  burnup: SprintBurnup
  stages: StatusShare[]
}

/** The sprint at a glance, in one strip: its time against its work, and where its tasks stand. Its days are in the
 *  page's header, so they are not said again here. */
export function SprintGlance({ sprint, burnup, stages }: Props) {
  return (
    <Surface as="section" aria-label="Sprint at a glance" p={{ base: 'md', md: 'lg' }} borderRadius="xl">
      <Grid sx={DASHBOARD_GLANCE} gap="xl" alignItems="start">
        <GlanceSignal label="Pace">
          <SprintPaceBars burnup={burnup} tone={paceTone(getSprintStatus(sprint))} />
        </GlanceSignal>
        <GlanceSignal label="Where the work is">
          <StageBar stages={stages} />
        </GlanceSignal>
      </Grid>
    </Surface>
  )
}
