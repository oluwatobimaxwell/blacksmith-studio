import { PlaceLink } from '../../place'
import { VStack } from '@chakra-ui/react'
import { Alert, PAGE_SIZE_MAX_W, SettingsSectionPage, Skeleton } from '@blacksmith/ui-kit'
import { DeploymentBody } from '../../environments/tabs/deployment/components/deployment-body'
import { DeploymentHero } from '../components/deployment-hero'
import { EnvironmentMissing } from '../components/environment-missing'
import { useEnvironmentDeployment } from '../hooks/use-environment-deployment'

/** One of an environment's deploys: its head, how it ended and everything about it, stopping it or deploying its
 *  commit again, and the switch between its views; under it, its log or how it runs now. */
export default function EnvironmentDeploymentPage() {
  const page = useEnvironmentDeployment()
  if (page.isEnvironmentMissing) {
    return <EnvironmentMissing />
  }
  return (
    <SettingsSectionPage
      title="Deploy"
      isTitleHidden
      contentMaxW={PAGE_SIZE_MAX_W.xl}
      breadcrumbItems={page.breadcrumbs}
      breadcrumbLinkAs={PlaceLink}
    >
      {page.isMissing ? (
        <Alert intent="warning">This deploy is not here any more.</Alert>
      ) : page.isLoading || !page.deployment ? (
        <Skeleton h="320px" borderRadius="xl" />
      ) : (
        <VStack align="stretch" spacing="xl">
          <DeploymentHero tab={page} />
          <DeploymentBody tab={page} />
        </VStack>
      )}
    </SettingsSectionPage>
  )
}
