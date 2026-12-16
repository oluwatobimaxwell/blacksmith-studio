import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { useBranchDeploymentView } from '../hooks/use-branch-deployment-view'
import { useBranchEnvironment } from '../hooks/use-branch-environment'
import { BranchDeploymentViews } from './branch-deployment-views'
import { BranchEnvironmentCard } from './branch-environment-card'

interface Props {
  projectId: string
  branch: string
  /** Over the card until the branch has deployed once, such as what a feature environment is for. */
  intro?: ReactNode
  /** Shown under the card until the branch has deployed once, such as what deploying it does. */
  beforeFirstDeploy?: ReactNode
}

/** A branch's feature environment, for any page that has a branch: its head, with its newest deploy's stages, then how
 *  it runs once served, its logs and build log a click away; before its first deploy, what it is and does. What the
 *  reader may do is the server's to say. */
export function BranchEnvironment({ projectId, branch, intro, beforeFirstDeploy }: Props) {
  const model = useBranchEnvironment(projectId, branch)
  const views = useBranchDeploymentView(model)
  return (
    <VStack align="stretch" spacing="lg">
      {!model.hasDeployed && intro}
      <BranchEnvironmentCard model={model} />
      {model.build.deployment ? <BranchDeploymentViews views={views} /> : !model.hasDeployed && beforeFirstDeploy}
    </VStack>
  )
}
