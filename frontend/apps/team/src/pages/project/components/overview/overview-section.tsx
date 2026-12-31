import { Flex } from '@blacksmith/ui-kit'
import { Grid } from '@chakra-ui/react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useLiveRail, type useOverview, type useSinceLastLook } from '../../hooks'
import { HomeFacts } from './home-facts'
import { LiveCard } from './live'
import { RecentArtifacts } from './recent-artifacts'
import { TeamGroup } from './team-group'
import { WaitingOnYou } from './waiting-on-you'
import { PAGE_WITH_FACTS } from '@/shared/utils'

type Props = ReturnType<typeof useOverview> & {
  since: ReturnType<typeof useSinceLastLook>
  /** Opens every task of the reader's in the page's right-hand panel. */
  onOpenMyTasks: () => void
}

/** The project at a glance, on the page: what waits on the reader, who is at work and the artifacts changed lately, a
 *  folding group of rows each; beside them, the facts (the sprint, its work, the environments, the pull requests) and
 *  what moves, live. */
export function OverviewSection({ since, onOpenMyTasks, ...overview }: Props) {
  const p = useBuildPath()
  const live = useLiveRail(overview.projectId ?? '', overview.sprint?.id, overview.environments)
  return (
    <Grid sx={PAGE_WITH_FACTS} columnGap="xxl" rowGap="xl" alignItems="start">
      <Flex direction="column" gap="xl" minW={0}>
        <WaitingOnYou needs={overview.needs} />
        <TeamGroup team={overview.team} teamHref={p.build(Path.ProjectSettingsMembers)} onOpenMyTasks={onOpenMyTasks} />
        <RecentArtifacts docs={overview.recentDocs} docsHref={p.build(Path.ProjectDocs)} />
      </Flex>
      <Flex direction="column" gap="xl" minW={0}>
        <HomeFacts
          sprintId={overview.sprint?.id}
          burnup={overview.burnup}
          stages={overview.stages}
          sprintDay={overview.sprintDay}
          environments={overview.environments}
          pullRequests={overview.pullRequests}
        />
        <LiveCard items={live.items} isLoading={live.isLoading} since={since} />
      </Flex>
    </Grid>
  )
}
