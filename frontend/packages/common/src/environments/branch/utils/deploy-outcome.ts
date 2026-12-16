import type { Deployment } from '@blacksmith/api'

export interface DeployOutcome {
  text: string
  isFailure: boolean
}

/** What a deploy that ended short says about itself: why it failed, or who stopped it. None for any other deploy. */
export function deployOutcome(
  deployment: Pick<Deployment, 'state' | 'error'> | null | undefined,
): DeployOutcome | null {
  if (!deployment?.error) return null
  if (deployment.state === 'failed') return { text: deployment.error, isFailure: true }
  if (deployment.state === 'stopped') return { text: deployment.error, isFailure: false }
  return null
}
