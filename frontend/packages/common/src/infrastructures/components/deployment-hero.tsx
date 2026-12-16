import { Box, HStack, VStack } from '@chakra-ui/react'
import { StatusPill, shortSha } from '@blacksmith/common/previews'
import { Flex, Surface, Text } from '@blacksmith/ui-kit'
import { BranchLabel } from '../../deploy-row/branch-label'
import { AddressList } from '../../environments/components/address-list'
import { CopyableValue } from '../../environments/tabs/deployment/components/copyable-value'
import { DeploymentActions } from '../../environments/tabs/deployment/components/deployment-actions'
import { DeploymentViewTabs } from '../../environments/tabs/deployment/components/deployment-view-tabs'
import type { DeploymentViewModel } from '../../environments/tabs/deployment/hooks/use-deployment-view'
import { deploymentDuration } from '../../environments/utils/deployment-duration'
import { deploymentSource } from '../../environments/utils/deployment-source'
import { deploymentStatus } from '../../environments/utils/deployment-status'
import { formatDuration } from '../../utils/format-duration'
import { formatRelativeTime } from '../../utils/format-relative-time'
import { StagesStrip } from '../../environments/components/stages-strip'
import { StatusGlowLayer } from '../../environments/components/status-glow-layer'

/** The head of one deploy's page, lit faintly in the colour of how it ended: how it ended and what it deployed, stopping
 *  it or deploying it again, why it failed when it did, its commit, branch, when, by whom and how long it took, where
 *  the one served answers, how far it got stage by stage, and, for the one served, the switch between how it runs,
 *  what its services print and how it was built along its foot. */
export function DeploymentHero({ tab }: { tab: DeploymentViewModel }) {
  const { deployment } = tab
  if (!deployment) return null
  const status = deploymentStatus(deployment, tab.liveId)
  const duration = deploymentDuration(deployment)
  return (
    <Surface
      as="section"
      aria-label={tab.title}
      position="relative"
      overflow="hidden"
      px={{ base: 'lg', md: 'xl' }}
      pt={{ base: 'lg', md: 'xl' }}
      pb={tab.isServed ? 0 : { base: 'lg', md: 'xl' }}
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
          <Box alignSelf="flex-start">
            <StatusPill status={status} />
          </Box>
          <Text
            as="h1"
            fontSize={{ base: '22px', md: '28px' }}
            fontWeight={600}
            letterSpacing="-0.03em"
            lineHeight="1.2"
            color="ink"
            noOfLines={2}
            title={tab.title}
          >
            {tab.title}
          </Text>
          {deployment.state === 'failed' && deployment.error && (
            <Text fontSize="13.5px" color="danger" noOfLines={3}>
              {deployment.error}
            </Text>
          )}
          <HStack spacing="lg" wrap="wrap" rowGap="xs" pt="xs">
            <HStack spacing="sm">
              <CopyableValue value={shortSha(deployment.commit_sha)} />
              {deployment.branch && <BranchLabel branch={deployment.branch} />}
            </HStack>
            <Text fontSize="13px" color="ink.muted">
              {`${formatRelativeTime(deployment.created_at)} · ${deploymentSource(deployment)}`}
            </Text>
            <Text fontSize="13px" color="ink.muted">
              {duration === null ? 'Still running' : `Took ${formatDuration(duration)}`}
            </Text>
          </HStack>
          {tab.isServed && deployment.addresses.length > 0 && <AddressList addresses={deployment.addresses} />}
        </VStack>
        <Flex flexShrink={0}>
          <DeploymentActions tab={tab} />
        </Flex>
      </Flex>
      {tab.stages && <StagesStrip label="Stages" stages={tab.stages} />}
      {tab.isServed && (
        <Flex position="relative" mt="lg">
          <DeploymentViewTabs value={tab.view} onChange={tab.setView} />
        </Flex>
      )}
    </Surface>
  )
}
