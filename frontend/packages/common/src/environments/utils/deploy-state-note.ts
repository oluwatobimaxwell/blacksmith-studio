import type { Deployment } from '@blacksmith/api'
import { deploymentStatus } from './deployment-status'

/** What a deploy's row says after its title when it did not simply go live: how it stands, red when it failed. */
export function deployStateNote(deployment: Deployment): { label: string; color: string } | null {
  if (deployment.state === 'succeeded') return null
  return {
    label: deploymentStatus(deployment).label,
    color: deployment.state === 'failed' ? 'danger' : 'ink.faint',
  }
}
