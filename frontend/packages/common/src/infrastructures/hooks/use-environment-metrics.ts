import { useMemo } from 'react'
import type { DeploySetup, DeployTarget } from '@blacksmith/api'
import { useStateParam } from '../../hooks/use-state-param'
import { useServerMetrics } from '../../environments/tabs/server/hooks/use-server-metrics'
import { deliveryMetrics } from '../../environments/tabs/overview/utils/delivery-metrics'
import { nodeOf } from '../../environments/utils/deploy-targets'
import { useTargetDeployMetrics } from '../../queries/deployments/use-target-deploy-metrics'
import { previousWindow } from '../../utils/previous-window'
import { trailingWindow } from '../../utils/trailing-window'

const NONE: never[] = []
/** The days an environment's own delivery is measured over. */
const DELIVERY_DAYS = 30

/** How an environment delivered over the last 30 days against the 30 before, as the server works it out; and how busy
 *  each of its servers has been, its main one first and another picked kept in the address, for the workspace's owners
 *  and admins, who see its servers in full. Its servers are as the project's setup names them. */
export function useEnvironmentMetrics(
  projectId: string,
  environment: DeployTarget | null,
  setup: DeploySetup | undefined,
) {
  const [picked, pickServer] = useStateParam('server', '')
  const window = useMemo(() => trailingWindow(DELIVERY_DAYS), [])
  const current = useTargetDeployMetrics(projectId, environment?.id ?? '', window).data
  const previous = useTargetDeployMetrics(
    projectId,
    environment?.id ?? '',
    previousWindow(window.dateFrom, window.dateTo),
  ).data
  const workspaceId = setup?.can_link_machines ? setup.workspace_id : ''
  const infrastructure = setup?.infrastructures.find((each) => each.id === environment?.infrastructure) ?? null
  const servers = infrastructure?.nodes ?? NONE
  const server = servers.find((each) => each.id === picked) ?? nodeOf(infrastructure)
  return {
    delivery: useMemo(
      () => (current ? deliveryMetrics(current, previous, `in the last ${DELIVERY_DAYS} days`) : NONE),
      [current, previous],
    ),
    canSeeServers: !!workspaceId,
    /** Its servers as the picker lists them, shown once there is more than one. */
    serverOptions: useMemo(() => servers.map((each) => ({ value: each.id, label: each.name })), [servers]),
    server,
    pickServer,
    charts: useServerMetrics(workspaceId, server?.state === 'waiting' ? '' : (server?.id ?? '')),
  }
}

export type EnvironmentMetricsModel = ReturnType<typeof useEnvironmentMetrics>
