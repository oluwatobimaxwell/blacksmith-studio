import type { DeployTarget } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common'
import {
  deploymentTitle,
  environmentHealth,
  serversLine,
  type EnvironmentHealth,
  type ServersLine,
} from '@blacksmith/common/environments'
import { shortSha } from '@blacksmith/common/previews'
import { environmentDeploysLink } from './environment-deploys-link'

/** One environment as its row reads: how it is, where it runs, what it serves, from which commit and when, and where
 *  it opens. */
export interface EnvironmentTile {
  health: EnvironmentHealth
  /** Its infrastructure and servers; null while it deploys nowhere. */
  servers: ServersLine | null
  /** What it serves, from which commit, when, and its branch: "Ship it · abc1234 · 2 hours ago · main". */
  line: string
  /** Its newest deploy in Infrastructures, or its Deployments there when it has none. */
  href: string
}

/** How an environment's tile reads: its health as every page reads it, the live deploy, and where it opens. */
export function environmentTile(environment: DeployTarget, infrastructuresHref: string): EnvironmentTile {
  const { live, latest } = environment
  return {
    health: environmentHealth(environment),
    servers: serversLine(environment.servers),
    line: [
      live ? deploymentTitle(live) : 'Nothing deployed yet',
      live && shortSha(live.commit_sha),
      live && formatRelativeTime(live.finished_at ?? live.created_at),
      environment.branch,
    ]
      .filter(Boolean)
      .join(' · '),
    href: environmentDeploysLink(infrastructuresHref, environment, latest?.id),
  }
}

/** The environments made in Infrastructures, in the order the server lists them, without the branches' feature
 *  environments. */
export function mainEnvironments(environments: DeployTarget[]): DeployTarget[] {
  return environments.filter((each) => each.kind !== 'feature')
}
