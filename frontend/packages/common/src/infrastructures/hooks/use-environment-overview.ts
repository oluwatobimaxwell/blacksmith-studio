import { deployStatus, runningSince } from '../../environments/tabs/overview/utils/deploy-status'
import { environmentReadiness } from '../utils/environment-readiness'
import { environmentRuntimeSource } from '../utils/environment-runtime-source'
import { useEnvironmentDeploying } from './use-environment-deploying'
import { useEnvironmentDeploys } from './use-environment-deploys'

const NONE: never[] = []

/** An environment's Overview: how it is now, said once with the deploy it is about and the one move that fits, its
 *  newest deploy at its foot with the way to every one; how it delivers and how busy its servers are; and the services of what it serves. Before its first deploy, what it still needs. Read from its deploys, which are read again while
 *  one runs. */
export function useEnvironmentOverview() {
  const deploys = useEnvironmentDeploys()
  const { section, environment, name, deployments, liveIds } = deploys
  const latest = deployments[0] ?? null
  const live = deployments.find((each) => liveIds.includes(each.id)) ?? null
  const status = latest ? deployStatus(live, latest, name, environment?.runtime) : null

  return {
    environment,
    name,
    isLoading: deploys.isLoading,
    projectId: section.projectId,
    canManage: section.canManage,
    setup: section.setup,
    status,
    runningSince: runningSince(latest),
    siteUrl: live?.url ?? '',
    live,
    runtimeSource: environmentRuntimeSource(environment, section.setup, live, section.canManage),
    /** Its newest deploy, at the foot of the status card, and its log. */
    latest,
    latestHref: latest ? deploys.deploymentHref(latest.id) : '',
    deploysHref: deploys.deploysHref,
    /** Every deploy to it, newest first, those it serves now, and where each opens. */
    deployments,
    liveIds,
    deploymentHref: deploys.deploymentHref,
    /** Before its first deploy: what it still needs. */
    checks: !status && environment ? environmentReadiness(environment, section.setup) : NONE,
    ...useEnvironmentDeploying(deploys),
  }
}

export type EnvironmentOverviewModel = ReturnType<typeof useEnvironmentOverview>
