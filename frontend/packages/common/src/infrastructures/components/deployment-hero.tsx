import { VStack } from '@chakra-ui/react'
import { shortSha } from '@blacksmith/common/previews'
import { CopyButton, Flex, Text } from '@blacksmith/ui-kit'
import { StatusPill } from '../../previews/status-pill/status-pill'
import { AddressList } from '../../environments/components/address-list'
import { DeploymentActions } from '../../environments/tabs/deployment/components/deployment-actions'
import { DeploymentViewTabs } from '../../environments/tabs/deployment/components/deployment-view-tabs'
import type { DeploymentViewModel } from '../../environments/tabs/deployment/hooks/use-deployment-view'
import { deploymentLine } from '../../environments/utils/deployment-line'
import { deploymentStatus } from '../../environments/utils/deployment-status'
import { StagesStrip } from '../../environments/components/stages-strip'

/** The head of one deploy's page, on the page with no panel round it: what it deployed and how it ended, stopping it or
 *  deploying it again at the end, why it failed when it did, its commit, branch, when, by whom and how long it took in
 *  a grey line, where the one served answers, how far it got stage by stage, and, for the one served, the switch
 *  between how it runs, what its services print and how it was built. */
export function DeploymentHero({ tab }: { tab: DeploymentViewModel }) {
  const { deployment } = tab
  if (!deployment) return null
  const status = deploymentStatus(deployment, tab.liveId)
  return (
    <VStack as="section" aria-label={tab.title} align="stretch" spacing="md">
      <Flex
        direction={{ base: 'column', md: 'row' }}
        justify="space-between"
        align={{ base: 'stretch', md: 'flex-start' }}
        gap="md"
      >
        <VStack align="stretch" spacing="2px" minW={0} flex={1}>
          <Flex align="center" gap="sm" minW={0} wrap="wrap">
            <Text as="h2" fontSize="17px" fontWeight={500} color="ink" noOfLines={2} title={tab.title}>
              {tab.title}
            </Text>
            <StatusPill status={status} isPlain />
          </Flex>
          {deployment.state === 'failed' && deployment.error && (
            <Text fontSize="13px" color="danger" noOfLines={3}>
              {deployment.error}
            </Text>
          )}
          <Flex align="center" gap="2px" minW={0}>
            <Text fontSize="13px" color="ink.muted" noOfLines={1}>
              {deploymentLine(deployment)}
            </Text>
            <CopyButton value={shortSha(deployment.commit_sha)} label="Copy the commit" isQuiet />
          </Flex>
          {tab.isServed && deployment.addresses.length > 0 && <AddressList addresses={deployment.addresses} />}
        </VStack>
        <Flex flexShrink={0}>
          <DeploymentActions tab={tab} />
        </Flex>
      </Flex>
      {tab.stages && <StagesStrip label="Stages" stages={tab.stages} />}
      {tab.isServed && <DeploymentViewTabs value={tab.view} onChange={tab.setView} />}
    </VStack>
  )
}
