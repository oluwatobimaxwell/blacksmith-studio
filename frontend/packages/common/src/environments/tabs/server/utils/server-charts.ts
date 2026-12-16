import { format } from 'date-fns'
import type { MachinePoint } from '@blacksmith/api'
import type { MetricChartPoint } from '@blacksmith/ui-kit'
import type { MachineSpan } from '../../../../queries/machines'

export interface ServerChart {
  key: 'cpu' | 'memory' | 'disk'
  label: string
  points: MetricChartPoint[]
  /** Its latest reading, for the chart's heading. Null before any. */
  latest: number | null
  peak: number | null
}

const CHARTS: { key: ServerChart['key']; label: string }[] = [
  { key: 'cpu', label: 'CPU' },
  { key: 'memory', label: 'Memory' },
  { key: 'disk', label: 'Disk' },
]

/** The spans to choose between, and what each reads as. */
export const SERVER_SPANS: { value: MachineSpan; label: string }[] = [
  { value: '1h', label: '1 hour' },
  { value: '24h', label: '24 hours' },
  { value: '7d', label: '7 days' },
]

/** A chart each for CPU, memory and disk, each a share out of 100, with its latest and highest reading. */
export function serverCharts(points: readonly MachinePoint[]): ServerChart[] {
  return CHARTS.map(({ key, label }) => {
    const series = points.map((point) => ({ at: point.at, value: point[key] }))
    const values = series.map((point) => point.value).filter((value): value is number => value !== null)
    return {
      key,
      label,
      points: series,
      latest: values[values.length - 1] ?? null,
      peak: values.length ? Math.max(...values) : null,
    }
  })
}

/** A point's time as the span calls for it: the clock within a day, the day too across a week. */
export function serverChartTime(span: MachineSpan): (at: string) => string {
  return (at) => format(new Date(at), span === '7d' ? 'EEE d MMM, HH:mm' : 'HH:mm')
}

export const formatShare = (value: number) => `${Math.round(value)}%`

/** What a chart shows, for a screen reader: "CPU use over time, now 18%, peak 47%". */
export function serverChartLabel(chart: ServerChart): string {
  const now = chart.latest !== null ? `, now ${formatShare(chart.latest)}` : ''
  const peak = chart.peak !== null ? `, peak ${formatShare(chart.peak)}` : ''
  return `${chart.label} use over time${now}${peak}`
}
