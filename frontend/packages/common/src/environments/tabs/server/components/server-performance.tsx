import { Activity } from 'lucide-react'
import { SimpleGrid, VStack } from '@chakra-ui/react'
import { EmptyState, Flex, SegmentedControl, Skeleton, Text } from '@blacksmith/ui-kit'
import type { ServerMetricsModel } from '../hooks/use-server-metrics'
import { SERVER_SPANS } from '../utils/server-charts'
import { ServerChartCard } from './server-chart-card'

/** How busy the server has been over the last hour, day or week: CPU, memory and disk side by side. */
export function ServerPerformance({ metrics }: { metrics: ServerMetricsModel }) {
  if (!metrics.isShown) return null
  return (
    <VStack align="stretch" spacing="sm">
      <Flex justify="space-between" align="center" gap="md">
        <Text fontSize="14px" fontWeight={500} color="ink.muted">
          Performance
        </Text>
        <SegmentedControl
          options={SERVER_SPANS}
          value={metrics.span}
          onChange={metrics.setSpan}
          size="xs"
          isFullWidth={false}
          ariaLabel="Span shown"
        />
      </Flex>
      {metrics.isLoading ? (
        <SimpleGrid columns={{ base: 1, lg: 3 }} spacing="sm">
          {metrics.charts.map((chart) => (
            <Skeleton key={chart.key} h="210px" borderRadius="lg" />
          ))}
        </SimpleGrid>
      ) : metrics.hasReadings ? (
        <SimpleGrid columns={{ base: 1, lg: 3 }} spacing="sm">
          {metrics.charts.map((chart) => (
            <ServerChartCard key={chart.key} chart={chart} formatTime={metrics.formatTime} />
          ))}
        </SimpleGrid>
      ) : (
        <EmptyState
          icon={<Activity />}
          title="No readings yet"
          description="The server sends one a minute while it is online. Its graphs fill in from there."
        />
      )}
    </VStack>
  )
}
