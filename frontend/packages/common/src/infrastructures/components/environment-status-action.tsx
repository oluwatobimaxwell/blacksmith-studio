import { deployLabel } from '../../environments/tabs/overview/utils/deploy-status'
import { StopDeployButton } from '../../environments/components/stop-deploy-button'
import type { EnvironmentOverviewModel } from '../hooks/use-environment-overview'
import { DeployEnvironmentButton } from './deploy-environment-button'

/** The one move that fits how the environment is: stop the deploy under way, for those who manage the project, deploy
 *  again after one failed, or deploy. Stopping goes through the record the deploy is filed under. */
export function EnvironmentStatusAction({ page }: { page: EnvironmentOverviewModel }) {
  const { status } = page
  if (status?.tone === 'deploying') {
    return page.canManage && status.shown.environment ? (
      <StopDeployButton projectId={page.projectId} environmentId={status.shown.environment} deployment={status.shown} />
    ) : null
  }
  if (!page.canDeploy) return null
  return <DeployEnvironmentButton deploying={page.deploying} label={deployLabel(status)} />
}
