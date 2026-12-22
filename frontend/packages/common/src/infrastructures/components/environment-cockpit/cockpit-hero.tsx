import { ExternalLink } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Flex, Link, LiveDot, Text } from '@blacksmith/ui-kit'
import { displayAddress } from '../../../previews/utils/display-address'
import { deployStages } from '../../../environments/tabs/deployment/utils/deploy-stages'
import { ElapsedSince } from '../../../environments/tabs/overview/components/elapsed-since'
import { LogLink } from '../../../environments/tabs/overview/components/log-link'
import { DETAIL_COLOR } from '../../../environments/tabs/overview/utils/deploy-status'
import { deploymentGlance } from '../../../environments/utils/deployment-glance'
import { deploymentTitle } from '../../../environments/utils/deployment-title'
import type { EnvironmentOverviewModel } from '../../hooks/use-environment-overview'
import { StagesStrip } from '../../../environments/components/stages-strip'
import { EnvironmentStatusAction } from '../environment-status-action'

/** The head of a deployed environment's overview, on the page with no panel round it: how it is in one line, and why
 *  when that needs saying, then the deploy it is about and its address in one grey line, the one move that fits at
 *  the end; under them, how far its newest deploy got, stage by stage. */
export function CockpitHero({ page }: { page: EnvironmentOverviewModel }) {
  const status = page.status
  if (!status) return null
  const stages = page.latest ? deployStages(page.latest) : null
  const shown = `${deploymentTitle(status.shown)} · ${deploymentGlance(status.shown)}`
  return (
    <VStack as="section" aria-label={page.name} align="stretch" spacing="md">
      <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} gap="md" wrap="wrap">
        <VStack align="stretch" spacing="2px" minW={0} flex={1}>
          <Flex align="center" gap="sm" minW={0} wrap="wrap">
            {status.dot && <LiveDot intent={status.dot} size="sm" />}
            <Text as="span" fontSize="15px" fontWeight={500} color="ink">
              {status.headline}
            </Text>
            {status.detail && (
              <Text as="span" fontSize="14px" color={DETAIL_COLOR[status.tone]}>
                {status.detail}
                {status.tone === 'deploying' && page.runningSince !== null && (
                  <ElapsedSince since={page.runningSince} />
                )}
                <LogLink href={page.latestHref} label={status.tone === 'failed' ? 'See why' : 'View log'} />
              </Text>
            )}
          </Flex>
          <Flex align="center" gap="sm" minW={0} fontSize="13px" color="ink.muted">
            <Text as="span" fontSize="inherit" color="inherit" noOfLines={1} title={shown} minW={0}>
              {shown}
            </Text>
            {page.siteUrl && (
              <Link
                href={page.siteUrl}
                isExternal
                display="inline-flex"
                alignItems="center"
                gap="4px"
                flexShrink={0}
                fontSize="inherit"
              >
                {displayAddress(page.siteUrl)}
                <ExternalLink size={12} aria-hidden />
              </Link>
            )}
          </Flex>
        </VStack>
        <EnvironmentStatusAction page={page} />
      </Flex>
      {stages && <StagesStrip label="Newest deploy" stages={stages} />}
    </VStack>
  )
}
