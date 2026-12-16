import { useCallback, useMemo, useState } from 'react'
import type { DeploymentAddress, RuntimeContainer, WebService } from '@blacksmith/api'
import { useStateParam } from '../../../../hooks/use-state-param'
import { useDeploymentRuntime } from '../../../../queries/deployments'
import { containerServices } from '../utils/container-services'
import { logLineService } from '../utils/log-line-service'
import { serviceFilterOptions } from '../utils/service-filter-options'
import { serviceNetworks } from '../utils/service-network'
import { runtimeLogLines } from '../utils/runtime-log-lines'
import { servicesByReach } from '../utils/service-reach'
import { useLogSearch } from './use-log-search'
import { useDeployLogSource } from './use-deploy-log-source'

const NONE: string[] = []

export interface RuntimeSource {
  /** The deploy's web services' own addresses, as it recorded them from its environment's configuration: those the
   *  web reaches directly. */
  addresses: DeploymentAddress[]
  /** The ports set for its web services, read when the server does not say which a service listens on. */
  webServices?: Pick<WebService, 'service' | 'port'>[]
  /** Whoever manages the project opens a terminal inside a service. */
  canManage: boolean
}

/** The deploy being served as it runs: its services, and in a drawer the logs as they print, of one service with all
 *  that is known about it or of every service together, searched, copied or downloaded. Read only while shown, since reading keeps its
 *  server following the logs. */
export function useRuntimeView(
  projectId: string,
  deploymentId: string,
  { addresses, webServices, canManage }: RuntimeSource,
) {
  const runtime = useDeploymentRuntime(projectId, deploymentId, true)
  const containers = runtime.data?.containers
  const all = runtime.data?.lines ?? NONE
  const services = useMemo(() => containerServices(containers ?? []), [containers])
  const lineServices = useMemo(() => all.map((line) => logLineService(line, services)), [all, services])
  const [service, setService] = useStateParam<string>('service', '')
  const shown = useMemo(
    () => (service ? all.filter((_, index) => lineServices[index] === service) : all),
    [all, lineServices, service],
  )
  const toLines = useCallback((lines: string[]) => runtimeLogLines(lines, services), [services])
  const log = useLogSearch(shown, service ? `${service}.log` : 'runtime.log', toLines)
  const logSource = useDeployLogSource('runtime', deploymentId)
  // Which logs the drawer shows: every service's, one container's, or none while it is shut.
  const [drawer, setDrawer] = useState<'all' | string | null>(null)
  const opened =
    drawer && drawer !== 'all' ? (containers?.find((container) => container.name === drawer) ?? null) : null
  const networks = useMemo(
    () => serviceNetworks(containers ?? [], addresses, webServices ?? []),
    [containers, addresses, webServices],
  )
  const byReach = useMemo(() => servicesByReach(containers ?? [], networks), [containers, networks])

  return {
    /** Every service it runs, in a steady order: each one's colour in the logs. */
    services,
    service,
    setService,
    /** Whether the server is connected now; while not, the services are only as it last reported them. */
    isServerOnline: runtime.data?.is_server_online ?? true,
    reportedAt: runtime.data?.reported_at ?? null,
    projectId,
    deploymentId,
    /** Where its logs come from, for lines picked from them. */
    logSource,
    /** A terminal inside a service is for those who manage the project. */
    canOpenTerminal: canManage,
    ...byReach,
    /** Every service, those the web reaches first. */
    ordered: useMemo(() => [...byReach.outside, ...byReach.inside], [byReach]),
    networks,
    /** Whether the logs drawer is open, on every service or on one. */
    isDrawerOpen: drawer !== null,
    /** The container the drawer is on; none while it shows every service. */
    opened,
    network: opened ? (networks.get(opened.name) ?? null) : null,
    /** One service's logs and details in the drawer. */
    open: (container: RuntimeContainer) => {
      setService(container.service)
      setDrawer(container.name)
    },
    /** Every service's logs together in the drawer, narrowed by service there. */
    openAll: () => {
      setService('')
      setDrawer('all')
    },
    close: () => {
      setService('')
      setDrawer(null)
    },
    serviceOptions: useMemo(() => serviceFilterOptions(services, lineServices), [services, lineServices]),
    log,
    isLoading: runtime.isPending,
    error: runtime.errorMessage,
    emptyLabel:
      log.emptyLabel ||
      (service
        ? `Nothing from ${service} yet. Its lines show here as it prints them.`
        : 'Waiting for the services to print something. New lines show here as they come.'),
  }
}

export type RuntimeViewModel = ReturnType<typeof useRuntimeView>
