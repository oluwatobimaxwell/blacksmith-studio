import { VStack } from '@chakra-ui/react'
import { Hammer } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import type { BranchDeploymentView } from '../hooks/use-branch-deployment-view'
import { DeploymentBody } from '../../tabs/deployment/components/deployment-body'
import { DeploymentViewTabs } from '../../tabs/deployment/components/deployment-view-tabs'

/** Under the branch's head: once it is served, how it runs, its logs, or its build log, by tab; before then, its newest
 *  build's log behind a button, so nothing scrolls by unasked. */
export function BranchDeploymentViews({ views }: { views: BranchDeploymentView }) {
  if (views.isServed) {
    return (
      <VStack align="stretch" spacing="md">
        <DeploymentViewTabs value={views.body.view} onChange={views.body.setView} />
        <DeploymentBody tab={views.body} isBuildHeaded />
      </VStack>
    )
  }
  if (!views.buildLog.isOpen) {
    return (
      <Button
        alignSelf="flex-start"
        size="sm"
        variant="secondary"
        leftIcon={<Hammer size={14} aria-hidden />}
        onClick={views.buildLog.onOpen}
      >
        Show the build log
      </Button>
    )
  }
  return <DeploymentBody tab={views.body} isBuildHeaded />
}
