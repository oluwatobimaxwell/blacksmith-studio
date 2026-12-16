import { RotateCcw } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Button } from '@blacksmith/ui-kit'
import { StopDeployButton } from '../../../components/stop-deploy-button'
import type { DeploymentViewModel } from '../hooks/use-deployment-view'

/** What whoever may deploy can do with this one: stop it while it runs, or deploy its commit again once it ended. */
export function DeploymentActions({ tab }: { tab: DeploymentViewModel }) {
  if (!tab.deployment) return null
  return (
    <HStack spacing="sm">
      {tab.canStop && (
        <StopDeployButton projectId={tab.projectId} environmentId={tab.environmentId} deployment={tab.deployment} />
      )}
      {tab.canDeployAgain && (
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<RotateCcw size={13} aria-hidden />}
          isLoading={tab.isDeployingAgain}
          onClick={tab.deployAgain}
        >
          Redeploy
        </Button>
      )}
    </HStack>
  )
}
