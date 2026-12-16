import { useState } from 'react'
import type { Environment, EnvironmentKindEnum, Machine } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { usePlaceService, useServicePlacements } from '../../../../queries/deployments'
import { environmentName } from '../../../utils/environment-name'
import { placementLine } from '../utils/placement-line'

/** Where the services that keep data run, for one environment at a time of those deploying to an infrastructure of
 *  several servers, staging's first; moving one to another server, with its data. `nodes` is empty unless it deploys
 *  across them. */
export function usePlacementsCard(
  projectId: string,
  environments: readonly Environment[],
  kinds: readonly EnvironmentKindEnum[],
  nodes: readonly Machine[],
) {
  const toast = useToast()
  const here = environments.filter((each) => kinds.includes(each.kind))
  const [pickedId, pick] = useState('')
  const environment =
    here.find((each) => each.id === pickedId) ?? here.find((each) => each.kind === 'staging') ?? here[0] ?? null
  const placements = useServicePlacements(nodes.length > 0 ? projectId : '', environment?.id ?? '')
  const place = usePlaceService(projectId, environment?.id ?? '')

  return {
    isShown: nodes.length > 0 && !!environment,
    environments: here.map((each) => ({ id: each.id, name: environmentName(each) })),
    environmentId: environment?.id ?? '',
    pick,
    isLoading: placements.isLoading,
    loadError: placements.error?.message ?? '',
    nodes,
    rows: (placements.data ?? []).map((placement) => ({
      placement,
      line: placementLine(placement, nodes),
      isLocked: !!placement.problem || !!placement.moving_to || place.isPending,
    })),
    move: (service: string, machine: string) =>
      environment &&
      place.mutate(
        { path: { project_id: projectId, id: environment.id, service }, body: { machine } },
        {
          onSuccess: () =>
            toast({
              intent: 'success',
              title: `Moving ${service}`,
              description: 'It is stopped while its data is copied, then starts there.',
            }),
          onError: (error) =>
            toast({ intent: 'danger', title: `Could not move ${service}`, description: error.message }),
        },
      ),
  }
}

export type PlacementsCardModel = ReturnType<typeof usePlacementsCard>
