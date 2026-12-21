import { VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { stageTotals, type SprintBurnup, type StatusShare } from '@/shared/utils'
import { PullRequestMix } from '@/shared/components/pull-request-mix'
import { Signal } from '@/shared/components/signal'
import { SprintPaceBars, StageBar } from '@/shared/components/sprint-glance'
import { mainEnvironments, pullRequestCounts, type OpenPullRequest, type ProjectHealth } from '../../utils'
import { useHomeSectionHrefs } from '../../hooks'
import { EnvironmentDots } from './environment-dots'

interface Props {
  burnup: SprintBurnup | null
  stages: StatusShare[]
  sprintDay: string
  /** How the sprint stands, the colour its work bar is drawn in. */
  sprintTone: ProjectHealth['tone']
  environments: DeployTarget[]
  pullRequests: OpenPullRequest[]
}

/** The facts column beside the overview's lists: the sprint's days against its work, its work by stage, each
 *  environment and how it stands, and the pull requests by review, each opening its section. */
export function HomeFacts({ burnup, stages, sprintDay, sprintTone, environments, pullRequests }: Props) {
  const hrefs = useHomeSectionHrefs()
  const { done, total } = stageTotals(stages)
  return (
    <VStack as="section" aria-label="How the project stands" align="stretch" spacing="lg">
      <Signal label="Sprint" meta={sprintDay} href={hrefs.sprint} isOnPage>
        {burnup ? (
          <SprintPaceBars burnup={burnup} tone={sprintTone} />
        ) : (
          <Text fontSize="13px" color="ink.faint">
            No sprint running
          </Text>
        )}
      </Signal>
      <Signal label="Work" meta={total ? `${done} of ${total} done` : undefined} href={hrefs.sprint} isOnPage>
        {total ? (
          <StageBar stages={stages} />
        ) : (
          <Text fontSize="13px" color="ink.faint">
            No tasks yet
          </Text>
        )}
      </Signal>
      <Signal label="Environments" href={hrefs.environments} isOnPage>
        <EnvironmentDots environments={mainEnvironments(environments)} />
      </Signal>
      <Signal
        label="Pull requests"
        meta={pullRequests.length ? String(pullRequests.length) : undefined}
        href={hrefs.pullRequests}
        isOnPage
      >
        <PullRequestMix counts={pullRequestCounts(pullRequests)} />
      </Signal>
    </VStack>
  )
}
