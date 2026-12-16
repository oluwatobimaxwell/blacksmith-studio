import type { DeployTarget } from '@blacksmith/api'
import type { LiveDotIntent } from '@blacksmith/ui-kit'
import { environmentHealth } from '@blacksmith/common/environments'
import { shortSha } from '@blacksmith/common/previews'

/** How an environment stands, as the face of the switcher says it. */
export interface EnvironmentFace {
  label: string
  dot: LiveDotIntent | null
  sha: string
}

/** How the open environment stands on the face of its switcher: its state in a word with its dot, and the commit it
 *  serves, if it serves one. */
export function environmentFace(environment: DeployTarget): EnvironmentFace {
  const { status } = environmentHealth(environment)
  return { label: status.label, dot: status.dot, sha: environment.live ? shortSha(environment.live.commit_sha) : '' }
}
