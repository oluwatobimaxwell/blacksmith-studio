import { organizationsMachinesMetricsRetrieveOptions, useApiQuery } from '@blacksmith/api'
import type { MachineSampleEvent } from '../../live/servers'
import { ChannelKind, EventType, useChannelEvent } from '../../realtime'

export type MachineSpan = '1h' | '24h' | '7d'

/** How busy a machine has been across the last hour, day or week: a point each step, empty steps where it was quiet;
 *  read again each time the server's reading for the minute is kept. */
export function useMachineMetrics(orgId: string, machineId: string, span: MachineSpan) {
  const query = useApiQuery({
    ...organizationsMachinesMetricsRetrieveOptions({ path: { org_id: orgId, machine_id: machineId }, query: { span } }),
    enabled: !!orgId && !!machineId,
    // The last span's graph stays up while another span loads, but never another server's.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[0].path.machine_id === machineId ? previous : undefined,
  })
  useChannelEvent<MachineSampleEvent>(ChannelKind.Workspace, machineId ? orgId : '', EventType.MachineSample, {
    onMessage: () => void query.refetch(),
    where: { machine: machineId },
  })
  return { points: query.data?.points ?? [], isLoading: query.isLoading }
}
