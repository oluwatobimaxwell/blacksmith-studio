import type { DeployEvent } from '../types'

/** A deploy's message says it ended: what figures worked out from finished deploys move on. */
export function deployEnded({ deployment }: DeployEvent): boolean {
  return deployment.state !== 'running'
}
