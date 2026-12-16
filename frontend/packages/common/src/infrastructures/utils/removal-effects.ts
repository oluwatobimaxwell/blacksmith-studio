import pluralize from 'pluralize'
import type { DeployTarget } from '@blacksmith/api'
import { kindLabel } from '../../environments/utils/deploy-targets'
import { kindSuccessor } from './kind-successor'

const CONFIGURATION = ['Its configuration: Compose files, services and rollout', 'Its variables', 'Its branch and type']

/** What removing an environment takes with it, its servers too when they are its alone; what it leaves, and why; and
 *  where the project's deploys of its type go after. */
export function removalEffects(environments: readonly DeployTarget[], environment: DeployTarget) {
  const type = kindLabel(environment.kind).toLowerCase()
  const { isActive, next } = kindSuccessor(environments, environment)
  const { servers, removes_servers: removesServers } = environment.removal
  const named = servers.join(', ')
  const goes = removesServers
    ? [
        ...CONFIGURATION,
        `Its ${pluralize('server', servers.length)}, ${named}, taken off the workspace and what runs on ${servers.length === 1 ? 'it' : 'them'} stopped`,
      ]
    : CONFIGURATION
  // What it leaves when its servers are not its alone, or are not for whoever removes it to remove.
  const stays = removesServers
    ? []
    : ['The infrastructure it deploys to, and its servers', 'What runs on them now, until it is deployed again']
  const deploys = !isActive
    ? null
    : next
      ? `The project's ${type} deploys go to ${next.name} once it is gone.`
      : `The project's ${type} deploys go nowhere once it is gone, until another ${type} environment is added.`
  return {
    goes,
    stays,
    deploys,
    /** Each to be ticked before it is removed: what goes, and where its deploys go after. */
    toConfirm: deploys ? [...goes, deploys] : goes,
  }
}
