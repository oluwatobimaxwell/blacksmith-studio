import { PlaceLink } from '../../../place'
import { ArrowRight, ExternalLink } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Button, Flex, Link, LiveDot, Surface, Text } from '@blacksmith/ui-kit'
import { displayAddress } from '../../../previews/utils/display-address'
import { deployStages } from '../../../environments/tabs/deployment/utils/deploy-stages'
import { ElapsedSince } from '../../../environments/tabs/overview/components/elapsed-since'
import { LogLink } from '../../../environments/tabs/overview/components/log-link'
import { DETAIL_COLOR } from '../../../environments/tabs/overview/utils/deploy-status'
import { deploymentLine } from '../../../environments/utils/deployment-line'
import { deploymentTitle } from '../../../environments/utils/deployment-title'
import type { EnvironmentOverviewModel } from '../../hooks/use-environment-overview'
import { StagesStrip } from '../../../environments/components/stages-strip'
import { StatusGlowLayer } from '../../../environments/components/status-glow-layer'
import { EnvironmentStatusAction } from '../environment-status-action'

/** The head of a deployed environment's overview, lit faintly in the colour of how it is: how it is in one large line
 *  and why, the deploy it is about with its commit, branch, when and by whom, its address, and the one move that fits;
 *  under them, how far its newest deploy got, stage by stage. */
export function CockpitHero({ page }: { page: EnvironmentOverviewModel }) {
  const status = page.status
  if (!status) return null
  const stages = page.latest ? deployStages(page.latest) : null
  return (
    <Surface
      as="section"
      aria-label={page.name}
      position="relative"
      overflow="hidden"
      p={{ base: 'lg', md: 'xl' }}
      borderRadius="xl"
    >
      <StatusGlowLayer dot={status.dot} />
      <Flex
        position="relative"
        direction={{ base: 'column', md: 'row' }}
        justify="space-between"
        align={{ base: 'stretch', md: 'flex-start' }}
        gap="lg"
      >
        <VStack align="stretch" spacing="sm" minW={0} flex={1}>
          <Text as="span" variant="eyebrow" color="ink.faint">
            {page.name}
          </Text>
          <Flex align="center" gap="sm" minW={0}>
            {status.dot && <LiveDot intent={status.dot} size="md" />}
            <Text
              as="h1"
              fontSize={{ base: '22px', md: '28px' }}
              fontWeight={600}
              letterSpacing="-0.03em"
              lineHeight="1.2"
              color="ink"
              noOfLines={2}
            >
              {status.headline}
            </Text>
          </Flex>
          {status.detail && (
            <Text fontSize="13.5px" color={DETAIL_COLOR[status.tone]}>
              {status.detail}
              {status.tone === 'deploying' && page.runningSince !== null && <ElapsedSince since={page.runningSince} />}
              <LogLink href={page.latestHref} label={status.tone === 'failed' ? 'See why' : 'View log'} />
            </Text>
          )}
          <VStack align="stretch" spacing="2px" minW={0} pt="xs">
            <Text fontSize="14px" color="ink.subtle" noOfLines={1} title={deploymentTitle(status.shown)}>
              {deploymentTitle(status.shown)}
            </Text>
            <Text fontFamily="mono" fontSize="11.5px" color="ink.faint" noOfLines={1}>
              {deploymentLine(status.shown)}
            </Text>
          </VStack>
          {page.siteUrl && (
            <Link
              href={page.siteUrl}
              isExternal
              display="inline-flex"
              alignItems="center"
              gap="4px"
              fontSize="13px"
              alignSelf="flex-start"
            >
              {displayAddress(page.siteUrl)}
              <ExternalLink size={12} aria-hidden />
            </Link>
          )}
        </VStack>
        <Flex direction="column" align={{ base: 'flex-start', md: 'flex-end' }} gap="sm" flexShrink={0}>
          <EnvironmentStatusAction page={page} />
          <Button
            as={PlaceLink}
            to={page.deploysHref}
            variant="subtle"
            size="xs"
            rightIcon={<ArrowRight size={12} aria-hidden />}
          >
            All deploys
          </Button>
        </Flex>
      </Flex>
      {stages && <StagesStrip label="Newest deploy" stages={stages} />}
    </Surface>
  )
}
