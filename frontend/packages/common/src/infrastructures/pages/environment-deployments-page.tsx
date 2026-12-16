import { VStack } from '@chakra-ui/react'
import { PAGE_SIZE_MAX_W, SettingsSectionPage, Text } from '@blacksmith/ui-kit'
import { DeploymentsList } from '../../environments/tabs/deployments/components/deployments-list'
import { DeployEnvironmentButton } from '../components/deploy-environment-button'
import { DeploymentsHero } from '../components/deployments-hero'
import { EnvironmentDeploysEmpty } from '../components/environment-deploys-empty'
import { EnvironmentMissing } from '../components/environment-missing'
import { useEnvironmentDeployments } from '../hooks/use-environment-deployments'

/** An environment's Deployments: how many there have been and how they ended, the last month of them a bar a day,
 *  and deploying it; then every deploy by day, each opening to its log. */
export default function EnvironmentDeploymentsPage() {
  const page = useEnvironmentDeployments()
  if (page.isMissing) {
    return <EnvironmentMissing />
  }
  const hasDeploys = page.list.total > 0
  return (
    <SettingsSectionPage
      title="Deployments"
      description={page.name}
      contentMaxW={PAGE_SIZE_MAX_W.xl}
      isLoading={page.isLoading}
    >
      <VStack align="stretch" spacing="lg" flex={1}>
        {hasDeploys && (
          <DeploymentsHero
            name={page.name}
            deployments={page.deployments}
            action={page.canDeploy ? <DeployEnvironmentButton deploying={page.deploying} /> : undefined}
          />
        )}
        {hasDeploys && page.refusal && (
          <Text fontSize="13px" color="ink.muted">
            {page.refusal}
          </Text>
        )}
        <DeploymentsList tab={page.list} empty={<EnvironmentDeploysEmpty page={page} />} />
      </VStack>
    </SettingsSectionPage>
  )
}
