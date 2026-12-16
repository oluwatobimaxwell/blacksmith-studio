import type { EnvironmentNotice } from '../../environments/utils/environment-notice'
import { environmentDeploysHref } from './environment-deploy-hrefs'
import { environmentSectionHref, SERVERS_SEGMENT } from './environment-sections'

/** Where a notice is acted on, in the environment's pages: the deploy it is about, its servers when it has none, else
 *  its overview. */
export function environmentNoticeHref(
  environmentHref: string,
  notice: Pick<EnvironmentNotice, 'kind' | 'deploymentId'>,
): string {
  if (notice.deploymentId) return environmentDeploysHref(environmentHref, notice.deploymentId)
  return environmentSectionHref(environmentHref, notice.kind === 'no_servers' ? SERVERS_SEGMENT : 'overview')
}
