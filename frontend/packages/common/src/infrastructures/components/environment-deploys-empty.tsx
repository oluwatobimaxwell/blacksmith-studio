import { History } from 'lucide-react'
import type { EnvironmentDeploymentsModel } from '../hooks/use-environment-deployments'
import { DeployEnvironmentButton } from './deploy-environment-button'
import { SectionEmpty } from './section-empty'

/** No deploy to the environment yet: deploying it, or why nothing deploys here by a button. */
export function EnvironmentDeploysEmpty({ page }: { page: EnvironmentDeploymentsModel }) {
  return (
    <SectionEmpty
      icon={<History />}
      title="No deploys yet"
      description={
        page.refusal ||
        `Each deploy of ${page.name} shows here: the commit it built, who or what started it, how it ended, and its log.`
      }
      action={page.canDeploy ? <DeployEnvironmentButton deploying={page.deploying} isLarge /> : undefined}
    />
  )
}
