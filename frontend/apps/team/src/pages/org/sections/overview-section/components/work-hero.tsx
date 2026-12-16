import { Link as RouterLink } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { SimpleGrid } from '@chakra-ui/react'
import { Button, Divider, Flex, Heading, Progress, Surface, Text } from '@blacksmith/ui-kit'
import { HeadlineParts } from '@/shared/components/headline-parts'
import { PullRequestMix } from '@/shared/components/pull-request-mix'
import { Signal } from '@/shared/components/signal'
import { HEALTH_GLOW } from '@/shared/utils/health-glow'
import type { WorkHome } from '../hooks/use-work-home'
import { EnvironmentTally } from './environment-tally'
import { byPage } from '@/shared/utils'

/**
 * The top of the workspace's home, in the project overview's shape: the day and who is reading, how the work stands in
 * one line of chips, worst first, then four signals across it: the sprints, their tasks, the environments and the
 * open pull requests. Faintly lit in the colour of how it stands.
 */
export function WorkHero({ home }: { home: WorkHome }) {
  const { totals, headline, links } = home

  return (
    <Surface
      as="section"
      aria-label="How the work stands"
      borderRadius="xl"
      sx={byPage({ base: { p: 'lg' }, md: { p: 'xl' } })}
      bgGradient={HEALTH_GLOW[headline.tone]}
    >
      <Flex
        sx={byPage({
          base: { flexDirection: 'column', alignItems: 'flex-start', gap: 'lg' },
          md: { flexDirection: 'row', alignItems: 'center', gap: 'xl' },
        })}
      >
        <Flex direction="column" gap="sm" flex={1} minW={0}>
          <Text as="span" variant="eyebrow" color={headline.tone}>
            {home.today}
          </Text>
          <Heading
            as="h1"
            sx={byPage({ base: { fontSize: '24px' }, md: { fontSize: '30px' } })}
            letterSpacing="-0.03em"
            lineHeight="1.15"
          >
            {home.greeting}
          </Heading>
          <HeadlineParts parts={headline.chips} />
        </Flex>
        {home.newProjectHref && (
          <Button
            as={RouterLink}
            to={home.newProjectHref}
            variant="secondary"
            leftIcon={<Plus size={14} aria-hidden />}
            flexShrink={0}
          >
            New project
          </Button>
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
        <Signal label="Sprints" meta={`${totals.running} running`} href={links.projects}>
          <Text fontSize="12.5px" color="ink.faint">
            {totals.idle ? `${totals.idle} of ${totals.projects} projects without one` : 'Every project has one'}
          </Text>
        </Signal>
        <Signal
          label="Tasks"
          meta={totals.tasksTotal ? `${totals.tasksDone} of ${totals.tasksTotal} done` : undefined}
          href={links.projects}
        >
          {totals.tasksTotal ? (
            <Progress
              value={totals.pct}
              size="xs"
              borderRadius="full"
              mt="xs"
              aria-label={`${totals.tasksDone} of ${totals.tasksTotal} tasks done`}
            />
          ) : (
            <Text fontSize="12.5px" color="ink.faint">
              No tasks in a running sprint
            </Text>
          )}
        </Signal>
        <Signal label="Environments" href={links.projects}>
          <EnvironmentTally counts={totals.environments} />
        </Signal>
        <Signal
          label="Pull requests"
          meta={totals.openPullRequests ? String(totals.openPullRequests) : undefined}
          href={links.projects}
        >
          <PullRequestMix counts={totals.pullRequests} />
        </Signal>
      </SimpleGrid>
    </Surface>
  )
}
