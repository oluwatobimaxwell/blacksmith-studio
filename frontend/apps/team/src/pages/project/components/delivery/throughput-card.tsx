import { Activity } from 'lucide-react'
import { Flex, LineChart, useChartTheme } from '@blacksmith/ui-kit'
import type { GranularityEnum, ThroughputPoint } from '@blacksmith/api'
import { formatBucketLabel } from '@blacksmith/common'
import { ChartLegend, DashboardCard } from '@/shared/components/dashboard-card'
import { hasThroughput, throughputSeries } from '../../utils'

interface Props {
  points: ThroughputPoint[]
  granularity: GranularityEnum
}

/** Over the window: tasks started, tasks shipped and pull requests merged, by day, week or month. */
export function ThroughputCard({ points, granularity }: Props) {
  const theme = useChartTheme()
  const series = throughputSeries(points)
  return (
    <DashboardCard
      title="Throughput"
      icon={<Activity size={13} strokeWidth={1.75} />}
      empty={hasThroughput(points) ? undefined : 'Nothing has moved in this window yet.'}
    >
      <LineChart
        height={220}
        categories={series.categories}
        series={[
          { name: 'Shipped', data: series.shipped, color: theme.key },
          { name: 'Started', data: series.started, color: theme.series },
          { name: 'PRs merged', data: series.merged, color: theme.inkFaint },
        ]}
        yMin={0}
        yFormatter={(value) => String(Math.round(value))}
        xFormatter={(bucket) => formatBucketLabel(bucket, granularity)}
        xTickAmount={6}
        showYAxis
      />
      <Flex gap="lg" mt="sm" wrap="wrap">
        <ChartLegend color={theme.key} label="Tasks shipped" />
        <ChartLegend color={theme.series} label="Tasks started" />
        <ChartLegend color={theme.inkFaint} label="PRs merged" />
      </Flex>
    </DashboardCard>
  )
}
