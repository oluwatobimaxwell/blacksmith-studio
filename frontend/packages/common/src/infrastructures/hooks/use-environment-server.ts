import { useMemo } from 'react'
import { useMainHandover } from '../../environments/tabs/server/hooks/use-main-handover'
import { mainLine } from '../../environments/tabs/server/utils/node-lines'
import { nodeOf } from '../../environments/utils/deploy-targets'
import { useServerMetrics } from '../../environments/tabs/server/hooks/use-server-metrics'
import { useStateParam } from '../../hooks/use-state-param'
import { useLinkMachineFlow } from '../../machines/hooks/use-link-machine-flow'
import { useMachineEdits } from '../../machines/hooks/use-machine-edits'
import { nodeRoleLabel } from '../../machines/utils/node-role'
import { serverPageTab, type ServerPageTab } from '../../machines/utils/server-page-tabs'
import { projectEnvironmentQueryKeys } from '../../queries/deployments'
import { environmentServerHref } from '../utils/environment-server-href'
import { environmentSectionHref } from '../utils/environment-sections'
import { serverEnvironments } from '../utils/server-environments'
import { useEnvironmentInfrastructure } from './use-environment-infrastructure'
import { useOpenEnvironment } from './use-open-environment'

/**
 * One of an environment's servers, on a page of its own: how it stands and how busy it has been, what runs on it, its
 * disk, and renaming it, making it the main server, updating its runner or removing it. For the workspace's owners
 * and admins, who manage its servers; the tab open is kept in the address.
 */
export function useEnvironmentServer() {
  const { section, environment, itemId: serverId, isMissing } = useOpenEnvironment()
  const { projectId } = section
  const { canManageServers, workspaceId, infrastructures, isLoading, full } = useEnvironmentInfrastructure(
    section,
    environment,
  )
  const machine = full?.nodes.find((each) => each.id === serverId) ?? null
  const main = nodeOf(full)
  const serversHref = environmentServerHref(section.hrefs.environment(environment?.id ?? ''))
  const machines = useMemo(() => infrastructures.flatMap((each) => each.nodes), [infrastructures])
  const edits = useMachineEdits(workspaceId, infrastructures, projectEnvironmentQueryKeys(projectId), () =>
    section.place.go(serversHref),
  )
  const handover = useMainHandover(workspaceId, full)
  const [tab, setTab] = useStateParam<string>('tab', 'overview')

  return {
    isLoading: section.isLoading || isLoading,
    isMissing,
    canManageServers,
    environmentName: environment?.name ?? '',
    serversHref,
    machine,
    /** On the main server, which runs their deploys: the environments deploying to its infrastructure. */
    environments:
      machine && machine.id === full?.main
        ? serverEnvironments(full.targets, section.environments, projectId, (id) =>
            environmentSectionHref(section.hrefs.environment(id), 'overview'),
          )
        : [],
    /** Once there are several: what the main server does. */
    mainLine: full && main && full.nodes.length > 1 ? mainLine(full, main.name) : '',
    /** The part it plays among the infrastructure's servers: Main, Manager or Worker. */
    role: machine ? nodeRoleLabel(machine, full?.main) : '',
    tab: serverPageTab(tab) as ServerPageTab,
    setTab: (next: ServerPageTab) => setTab(next === 'overview' ? '' : next),
    edits,
    handover,
    /** Making it the main server, where it can be now. */
    makeMain: handover.canMake(machine) ? () => handover.ask(machine) : undefined,
    link: useLinkMachineFlow(workspaceId, machines, projectId),
    metrics: useServerMetrics(workspaceId, machine?.state === 'waiting' ? '' : (machine?.id ?? '')),
  }
}

export type EnvironmentServerModel = ReturnType<typeof useEnvironmentServer>
