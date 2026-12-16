import { HStack } from '@chakra-ui/react'
import { Flex, MetricChart, Surface, Text } from '@blacksmith/ui-kit'
import { formatShare, serverChartLabel, type ServerChart } from '../utils/server-charts'

interface Props {
  chart: ServerChart
  formatTime: (at: string) => string
}

/** One measure of the server over the span: its name, latest and highest reading, and its graph. */
export function ServerChartCard({ chart, formatTime }: Props) {
  return (
    <Surface borderRadius="lg" px="md" pt="md" pb="sm">
      <Flex justify="space-between" align="baseline" mb="md" gap="sm">
        <Text fontSize="13px" fontWeight={600} color="ink">
          {chart.label}
        </Text>
        <HStack spacing="sm" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {chart.peak !== null && (
            <Text fontSize="11.5px" color="ink.faint">
              Peak {formatShare(chart.peak)}
            </Text>
          )}
          <Text fontSize="15px" fontWeight={600} color="ink">
            {chart.latest === null ? '–' : formatShare(chart.latest)}
          </Text>
        </HStack>
      </Flex>
      <MetricChart
        points={chart.points}
        max={100}
        formatValue={formatShare}
        formatTime={formatTime}
        plotHeight="120px"
        ariaLabel={serverChartLabel(chart)}
      />
    </Surface>
  )
}
