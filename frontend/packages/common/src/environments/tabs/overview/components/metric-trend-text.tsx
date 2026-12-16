import { Text } from '@blacksmith/ui-kit'
import { TREND_COLOR } from '../utils/metric-look'
import type { MetricTrend } from '../utils/metric-trend'

/** A delivery figure's change on the period before, in the colour of whether it went the right way. */
export function MetricTrendText({ trend }: { trend: MetricTrend }) {
  return (
    <Text
      as="span"
      fontFamily="mono"
      fontSize="11px"
      fontWeight={600}
      color={TREND_COLOR[trend.tone]}
      title="Against the period before"
    >
      {trend.text}
    </Text>
  )
}
