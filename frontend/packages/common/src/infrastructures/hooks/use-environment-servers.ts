import { useMemo } from 'react'
import { usePlacementsCard } from '../../environments/tabs/server/hooks/use-placements-card'
import { handoverLine } from '../../environments/tabs/server/utils/node-lines'
import { useLinkMachineFlow } from '../../machines/hooks/use-link-machine-flow'
import { useEnvironments } from '../../queries/deployments'
import { alsoDeploying } from '../utils/also-deploying'
import { emptyServersLine } from '../utils/empty-servers-line'
import { environmentServerHref } from '../utils/environment-server-href'
import { serverChoices } from '../utils/server-choices'
import { serverTiles } from '../utils/server-tiles'
import { useEnvironmentInfrastructure } from './use-environment-infrastructure'
import { useOpenEnvironment } from './use-open-environment'
import { usePointEnvironment } from './use-point-environment'

/**
 * An environment's Servers: each server it deploys to, opening on a page of its own, and adding another, its first making
 * what they deploy as together. The workspace's owners and admins see them in full and change them, whoever else
 * deploys there; other managers see what the project's setup says of them.
 */
export function useEnvironmentServers() {
  const { section, environment, isMissing } = useOpenEnvironment()
  const { projectId, setup, environments } = section
  const { canManageServers, workspaceId, infrastructures, isLoading, deploysTo, full, choice } =
    useEnvironmentInfrastructure(section, environment)
  const machines = useMemo(() => infrastructures.flatMap((each) => each.nodes), [infrastructures])
  const pointing = usePointEnvironment(projectId, environment)
  const link = useLinkMachineFlow(workspaceId, machines, projectId, (machine) => pointing.point(machine.infrastructure))

  const infrastructure = full ?? choice
  const tiles = useMemo(() => serverTiles(full, choice), [full, choice])
  const also = useMemo(
    () => (environment ? alsoDeploying(environment, environments, full?.targets ?? [], projectId) : []),
    [environment, environments, full, projectId],
  )
  // Sharing servers already linked is for an environment with none: one that has servers would be moved, not added to.
  const choices = useMemo(
    () =>
      deploysTo
        ? []
        : serverChoices(
            canManageServers ? infrastructures : (setup?.infrastructures ?? []),
            environments,
            projectId,
            deploysTo,
          ),
    [deploysTo, canManageServers, infrastructures, setup, environments, projectId],
  )
  const projectEnvironments = useEnvironments(projectId)

  return {
    environment,
    name: environment?.name ?? '',
    isMissing,
    isLoading: section.isLoading || isLoading,
    canManageServers,
    deploysNowhere: !deploysTo,
    /** Who else deploys to its servers, whom a change to them reaches too. */
    also,
    /** Each of its servers, opened for the workspace's admins. */
    tiles,
    /** A server's own page, where it is managed. */
    open: (machine: { id: string }) =>
      section.place.go(environmentServerHref(section.hrefs.environment(environment?.id ?? ''), machine.id)),
    /** Its main server, marked among them. */
    mainId: infrastructure?.main ?? null,
    /** Under its servers: how a move to another main stands. */
    handoverLine: full ? handoverLine(full) : null,
    /** Linking a new server, for the workspace's owners and admins. */
    canLinkServer: canManageServers,
    /** Servers linked already that it can share, while it has none. */
    choices,
    share: pointing.point,
    canAddServer: canManageServers || choices.length > 0,
    /** Under "No servers yet": how it gets some. */
    emptyLine: emptyServersLine(environment?.name ?? '', canManageServers, choices.length > 0),
    /** Its first server, or another joining those it has. */
    addServer: () => (full ? link.openInto(full) : link.open()),
    link,
    placements: usePlacementsCard(
      projectId,
      projectEnvironments.data ?? [],
      environment ? [environment.kind] : [],
      full?.mode === 'swarm' ? full.nodes : [],
    ),
  }
}

export type EnvironmentServersModel = ReturnType<typeof useEnvironmentServers>
