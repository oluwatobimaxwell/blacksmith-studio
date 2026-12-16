import type { Deployment } from '@blacksmith/api'
import { shortSha } from '@blacksmith/common/previews'

/** What a deploy is called: its commit's first line, or the commit itself. */
export function deploymentTitle(deployment: Pick<Deployment, 'commit_message' | 'commit_sha'>): string {
  return deployment.commit_message || shortSha(deployment.commit_sha) || 'Deploy'
}
