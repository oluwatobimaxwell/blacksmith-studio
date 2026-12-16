import { BarChart3 } from 'lucide-react'
import { BarChart, Flex, useChartTheme } from '@blacksmith/ui-kit'
import type { SprintVelocity } from '@blacksmith/api'
import { ChartLegend, DashboardCard } from '@/shared/components/dashboard-card'
import { velocitySeries } from '../../utils'

/** Each sprint's planned tasks beside what it shipped: how close the team lands to what it takes on. */
export function VelocityCard({ velocity }: { velocity: SprintVelocity[] }) {
  const theme = useChartTheme()
  const series = velocitySeries(velocity)
  return (
    <DashboardCard
      title="Velocity per sprint"
      icon={<BarChart3 size={13} strokeWidth={1.75} />}
      empty={velocity.length === 0 ? 'No sprint has run in this window yet.' : undefined}
    >
      <BarChart
        height={220}
        categories={series.categories}
        series={[
          { name: 'Planned', data: series.planned, color: theme.series },
          { name: 'Shipped', data: series.shipped, color: theme.key },
        ]}
        yFormatter={(value) => String(Math.round(value))}
        showYAxis
      />
      <Flex gap="lg" mt="sm">
        <ChartLegend color={theme.series} label="Planned" />
        <ChartLegend color={theme.key} label="Shipped" />
      </Flex>
    </DashboardCard>
  )
}
