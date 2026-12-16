import { Flex } from '@blacksmith/ui-kit'
import { Grid } from '@chakra-ui/react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useLiveRail, type useOverview, type useSinceLastLook } from '../../hooks'
import { LiveCard } from './live'
import { NeedsYouCard } from './needs-you-card'
import { RecentDocsCard } from './recent-docs-card'
import { StatusHero } from './status-hero'
import { TeamAtWorkCard } from './team-at-work-card'
import { byPage } from '@/shared/utils'

type Props = ReturnType<typeof useOverview> & {
  since: ReturnType<typeof useSinceLastLook>
  /** Opens every task of the reader's in the page's right-hand panel. */
  onOpenMyTasks: () => void
}

/** The project as a command centre: how it stands and where to go next across the top, then the reader's queue to
 *  work through, who is at work and the docs changed lately, beside a live rail of what changed and what moves. */
export function OverviewSection({ since, onOpenMyTasks, ...overview }: Props) {
  const p = useBuildPath()
  const live = useLiveRail(overview.projectId ?? '', overview.sprint?.id, overview.environments)
  return (
    <Flex direction="column" gap="lg">
      <StatusHero
        projectName={overview.project?.name ?? 'Project'}
        health={overview.health}
        headline={overview.headline}
        sprint={overview.sprint}
        burnup={overview.burnup}
        stages={overview.stages}
        sprintDay={overview.sprintDay}
        sprintTone={overview.verdict?.tone ?? 'success'}
        environments={overview.environments}
        pullRequests={overview.pullRequests}
      />
      <Grid
        sx={byPage({
          base: { gridTemplateColumns: 'minmax(0, 1fr)' },
          lg: { gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)' },
        })}
        gap="lg"
        alignItems="start"
      >
        <Flex direction="column" gap="lg" minW={0}>
          <NeedsYouCard needs={overview.needs} />
          <TeamAtWorkCard
            team={overview.team}
            teamHref={p.build(Path.ProjectSettingsMembers)}
            onOpenMyTasks={onOpenMyTasks}
          />
          {overview.recentDocs.length > 0 && (
            <RecentDocsCard
              docs={overview.recentDocs}
              docsHref={p.build(Path.ProjectDocs)}
              docHref={overview.docHref}
            />
          )}
        </Flex>
        <LiveCard items={live.items} isLoading={live.isLoading} since={since} />
      </Grid>
    </Flex>
  )
}
