import type { Deployment } from '@blacksmith/api'

/** How long a deploy took, in seconds; null while it runs. */
export function deploymentDuration(deployment: Pick<Deployment, 'created_at' | 'finished_at'>): number | null {
  if (!deployment.finished_at) return null
  return Math.max(0, Math.round((Date.parse(deployment.finished_at) - Date.parse(deployment.created_at)) / 1000))
}
