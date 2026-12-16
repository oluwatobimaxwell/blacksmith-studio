import type { Deployment } from '@blacksmith/api'

/** Who or what started a deploy: "By Ada", "On merge", "On push". */
export function deploymentSource(deployment: Pick<Deployment, 'trigger' | 'started_by'>): string {
  if (deployment.trigger === 'merge') return 'On merge'
  if (deployment.trigger === 'push') return 'On push'
  return deployment.started_by ? `By ${deployment.started_by}` : 'By hand'
}
