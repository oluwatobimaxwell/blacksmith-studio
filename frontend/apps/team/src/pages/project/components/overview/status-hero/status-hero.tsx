import { Link as RouterLink } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { SimpleGrid } from '@chakra-ui/react'
import { Button, Divider, Flex, Heading, Surface, Text } from '@blacksmith/ui-kit'
import type { DeployTarget, Sprint } from '@blacksmith/api'
import { NewSprintButton } from '@/shared/components/new-sprint-button'
import type { SprintBurnup, StatusShare } from '@/shared/utils'
import {
  mainEnvironments,
  pullRequestCounts,
  stageTotals,
  type OpenPullRequest,
  type ProjectHealth,
} from '../../../utils'
import { useHomeSectionHrefs } from '../../../hooks'
import { EnvironmentDots } from './environment-dots'
import { HeadlineParts, type HeadlinePart } from '@/shared/components/headline-parts'
import { HEALTH_GLOW } from '@/shared/utils/health-glow'
import { HealthRing } from './health-ring'
import { PullRequestMix } from '@/shared/components/pull-request-mix'
import { Signal } from '@/shared/components/signal'
import { SprintPaceBars, StageBar } from '@/shared/components/sprint-glance'
import { byPage } from '@/shared/utils'

interface Props {
  projectName: string
  health: ProjectHealth
  headline: HeadlinePart[]
  sprint: Sprint | null | undefined
  burnup: SprintBurnup | null
  stages: StatusShare[]
  sprintDay: string
  /** How the sprint stands, the colour its work bar is drawn in. */
  sprintTone: ProjectHealth['tone']
  environments: DeployTarget[]
  pullRequests: OpenPullRequest[]
}

/**
 * The top of the overview: the project's health as a ring, its name, and one line of what matters, worst first, with
 * the next place to go; then four signals, each opening its section: the sprint's days against its work, its work by
 * stage, each
 * environment and how it stands, and the pull requests by review. Faintly lit in the colour of its health.
 */
export function StatusHero({
  projectName,
  health,
  headline,
  sprint,
  burnup,
  stages,
  sprintDay,
  sprintTone,
  environments,
  pullRequests,
}: Props) {
  const hrefs = useHomeSectionHrefs()
  const { done, total } = stageTotals(stages)
  return (
    <Surface
      as="section"
      aria-label="How the project stands"
      borderRadius="xl"
      sx={byPage({ base: { p: 'lg' }, md: { p: 'xl' } })}
      bgGradient={HEALTH_GLOW[health.tone]}
    >
      <Flex
        sx={byPage({
          base: { flexDirection: 'column', alignItems: 'flex-start', gap: 'lg' },
          md: { flexDirection: 'row', alignItems: 'center', gap: 'xl' },
        })}
      >
        <HealthRing health={health} />
        <Flex direction="column" gap="sm" flex={1} minW={0}>
          <Text as="span" variant="eyebrow" color={health.tone}>
            {health.label}
          </Text>
          <Heading
            as="h1"
            sx={byPage({ base: { fontSize: '24px' }, md: { fontSize: '30px' } })}
            letterSpacing="-0.03em"
            lineHeight="1.15"
            noOfLines={2}
          >
            {projectName}
          </Heading>
          <HeadlineParts parts={headline} />
        </Flex>
        {sprint ? (
          <Button
            as={RouterLink}
            to={hrefs.sprint}
            variant="secondary"
            rightIcon={<ArrowRight size={14} aria-hidden />}
            flexShrink={0}
          >
            Open sprint
          </Button>
        ) : (
          <NewSprintButton isPrimary label="Plan a sprint" />
        )}
      </Flex>
      <Divider sx={byPage({ base: { my: 'lg' }, md: { my: 'xl' } })} />
      <SimpleGrid
        spacingX="xl"
        spacingY="lg"
        sx={byPage({
          base: { gridTemplateColumns: 'repeat(1, minmax(0, 1fr))' },
          sm: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
          xl: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' },
        })}
      >
        <Signal label="Sprint" meta={sprintDay} href={hrefs.sprint}>
          {burnup ? (
            <SprintPaceBars burnup={burnup} tone={sprintTone} />
          ) : (
            <Text fontSize="12.5px" color="ink.faint">
              No sprint running
            </Text>
          )}
        </Signal>
        <Signal label="Work" meta={total ? `${done} of ${total} done` : undefined} href={hrefs.sprint}>
          {total ? (
            <StageBar stages={stages} />
          ) : (
            <Text fontSize="12.5px" color="ink.faint">
              No tasks yet
            </Text>
          )}
        </Signal>
        <Signal label="Environments" href={hrefs.environments}>
          <EnvironmentDots environments={mainEnvironments(environments)} />
        </Signal>
        <Signal
          label="Pull requests"
          meta={pullRequests.length ? String(pullRequests.length) : undefined}
          href={hrefs.pullRequests}
        >
          <PullRequestMix counts={pullRequestCounts(pullRequests)} />
        </Signal>
      </SimpleGrid>
    </Surface>
  )
}
