import { useMemo } from 'react'
import type { Deployment } from '@blacksmith/api'
import { useStateParams } from '../../../../hooks/use-state-params'
import { deploymentDays, deploymentFilters, type DeploymentFilter } from '../utils/deployment-days'

interface Options {
  deployments: Deployment[]
  isLoading: boolean
  hrefOf: (deploymentId: string) => string
  /** The deploys being served, each read as live. */
  liveIds: readonly string[]
}

/** Deploys a day at a time, narrowed to those that went live or failed and by what was typed, each linking to its
 *  log. The filter and the search live in the address. */
export function useDeploymentList({ deployments, isLoading, hrefOf, liveIds }: Options) {
  const [params, setParams] = useStateParams({ show: 'all', q: '' })
  const filter: DeploymentFilter = params.show === 'succeeded' || params.show === 'failed' ? params.show : 'all'
  return {
    days: useMemo(() => deploymentDays(deployments, filter, params.q), [deployments, filter, params.q]),
    total: deployments.length,
    filters: useMemo(() => deploymentFilters(deployments), [deployments]),
    filter,
    setFilter: (next: DeploymentFilter) => setParams({ show: next }),
    query: params.q,
    setQuery: (next: string) => setParams({ q: next }),
    isLoading,
    hrefOf,
    liveIds,
  }
}

export type DeploymentListModel = ReturnType<typeof useDeploymentList>
