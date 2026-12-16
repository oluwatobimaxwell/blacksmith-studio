import { usePlace } from '../../place'
import { environmentSectionHref, SERVERS_SEGMENT } from '../utils/environment-sections'
import { useDeployEnvironment } from './use-deploy-environment'
import type { EnvironmentDeploysModel } from './use-environment-deploys'

/** Deploying the environment from its page, once confirmed, then opening the deploy; or why it has no Deploy button. */
export function useEnvironmentDeploying({
  section,
  environment,
  environmentHref,
  deploymentHref,
}: EnvironmentDeploysModel) {
  const { go } = usePlace()
  const refusal = environment?.deploy_refusal ?? ''
  return {
    canDeploy: !!environment && !refusal,
    /** Why it has no Deploy button, when it has none. */
    refusal,
    deploying: useDeployEnvironment(
      section.projectId,
      environment,
      environmentSectionHref(environmentHref, SERVERS_SEGMENT),
      (id) => go(deploymentHref(id)),
    ),
  }
}
