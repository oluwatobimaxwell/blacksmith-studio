import { TrendingUp } from 'lucide-react'
import { Flex, LineChart, Text, useChartTheme } from '@blacksmith/ui-kit'
import type { SprintBurnup } from '@/shared/utils'
import { ChartLegend, DashboardCard } from '@/shared/components/dashboard-card'
import { burnupToday } from '../../utils'

/** Tasks done day by day against an even pace to the sprint's end, and where they stand today against it. Above the
 *  pace is ahead; under it, behind. */
export function BurnupCard({ burnup }: { burnup: SprintBurnup }) {
  const theme = useChartTheme()
  const today = burnupToday(burnup)
  return (
    <DashboardCard
      title="Burn-up"
      icon={<TrendingUp size={13} strokeWidth={1.75} />}
      action={
        today && (
          <Text as="span" fontSize="12px" color="ink.faint">
            Today: {today.done} done, {today.onPace} on pace
          </Text>
        )
      }
    >
      <LineChart
        height={200}
        categories={burnup.days}
        series={[
          { name: 'Done', data: burnup.done, color: theme.key },
          { name: 'Even pace', data: burnup.ideal, color: theme.inkFaint },
        ]}
        yMin={0}
        yMax={Math.max(1, burnup.scope)}
        yFormatter={(value) => String(Math.round(value))}
        xTickAmount={6}
        smooth={false}
        showYAxis
      />
      <Flex gap="lg" mt="sm">
        <ChartLegend color={theme.key} label="Done" />
        <ChartLegend color={theme.inkFaint} label="Even pace" />
      </Flex>
    </DashboardCard>
  )
}
