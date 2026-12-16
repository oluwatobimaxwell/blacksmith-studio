import { useMemo } from 'react'
import { useStateParam } from '../../../../hooks/use-state-param'
import { useMachineMetrics, type MachineSpan } from '../../../../queries/machines'
import { serverChartTime, serverCharts } from '../utils/server-charts'

/** How busy the viewed server has been over the span picked: a chart each for CPU, memory and disk. Nothing to read
 *  for somebody who cannot see the workspace's servers in full, or for one not connected yet. */
export function useServerMetrics(workspaceId: string, machineId: string) {
  const [span, setSpan] = useStateParam<MachineSpan>('span', '1h')
  const { points, isLoading } = useMachineMetrics(workspaceId, machineId, span)
  const charts = useMemo(() => serverCharts(points), [points])
  return {
    isShown: !!workspaceId && !!machineId,
    span,
    setSpan,
    charts,
    isLoading,
    /** Whether anything has been heard over the span: a server linked a minute ago has no graph yet. */
    hasReadings: charts.some((chart) => chart.latest !== null),
    formatTime: useMemo(() => serverChartTime(span), [span]),
  }
}

export type ServerMetricsModel = ReturnType<typeof useServerMetrics>
