import type { Deployment } from '@blacksmith/api'

/** What a deploy did, in the words its line in the chat leads with: done, failed, or under way. */
export function deployStepTitle(deployment: Deployment | null, branch: string): string {
  const where = branch || 'this branch'
  if (deployment?.state === 'succeeded') return `Deployed ${where}`
  if (deployment?.state === 'failed') return `Deploying ${where} failed`
  return `Deploying ${where}`
}
