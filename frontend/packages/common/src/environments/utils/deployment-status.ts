import type { Deployment } from '@blacksmith/api'
import { previewStatus, type PreviewStatus } from '@blacksmith/common/previews'

/** How a deploy reads in a status pill: the preview's looks, so both sections speak the same way. Of the deploys that
 *  went live only the environment's newest is served; given `liveId`, an earlier one reads as replaced. */
export function deploymentStatus(
  deployment: Pick<Deployment, 'id' | 'state'> | null | undefined,
  liveId?: string,
): PreviewStatus {
  if (!deployment) return previewStatus('not_deployed')
  if (deployment.state === 'running') return { ...previewStatus('building'), label: 'Deploying' }
  if (deployment.state === 'failed') return previewStatus('failed')
  if (deployment.state === 'stopped') return previewStatus('stopped')
  if (liveId !== undefined && deployment.id !== liveId) return previewStatus('replaced')
  return previewStatus('live')
}
