import { VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { stageTotals, type SprintBurnup, type StatusShare } from '@/shared/utils'
import { PullRequestMix } from '@/shared/components/pull-request-mix'
import { Signal } from '@/shared/components/signal'
import { StageBar } from '@/shared/components/sprint-glance'
import { mainEnvironments, pullRequestCounts, sprintPaceLine, type OpenPullRequest } from '../../utils'
import { useHomeFactHrefs } from '../../hooks'
import { EnvironmentDots } from './environment-dots'

interface Props {
  /** The running sprint, which the sprint and pull request facts open. */
  sprintId?: string
  burnup: SprintBurnup | null
  stages: StatusShare[]
  sprintDay: string
  environments: DeployTarget[]
  pullRequests: OpenPullRequest[]
}

/** The facts column beside the overview's lists: the sprint's work by stage with how far it has come against its
 *  days in a line, each environment and how it stands, and the pull requests by review, each opening where it is worked on. */
export function HomeFacts({ sprintId, burnup, stages, sprintDay, environments, pullRequests }: Props) {
  const hrefs = useHomeFactHrefs(sprintId)
  const { done, total } = stageTotals(stages)
  return (
    <VStack as="section" aria-label="How the project stands" align="stretch" spacing="lg">
      <Signal label="Sprint" meta={burnup ? sprintDay : undefined} href={hrefs.sprint} isOnPage>
        <VStack align="stretch" spacing="sm">
          {total > 0 && <StageBar stages={stages} isBare />}
          <Text fontSize="13px" color={total ? 'ink.muted' : 'ink.faint'}>
            {sprintPaceLine(burnup, done, total)}
          </Text>
        </VStack>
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
