import type { DeployTarget, Deployment } from '@blacksmith/api'

/** The environment a deploy is of, among those listed: the one it is open on, else the one it serves or last made it
 *  for; and that deploy as the environment has it. */
export function deploymentEnvironment(environments: readonly DeployTarget[], deploymentId: string, openOn = '') {
  const environment =
    environments.find((each) => each.id === openOn) ??
    environments.find((each) => each.live?.id === deploymentId || each.latest?.id === deploymentId) ??
    null
  const deployment =
    [environment?.live, environment?.latest].find((each): each is Deployment => each?.id === deploymentId) ?? null
  return { environment, deployment }
}
