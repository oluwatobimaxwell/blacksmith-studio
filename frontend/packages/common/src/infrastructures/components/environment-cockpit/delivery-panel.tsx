import { Box } from '@chakra-ui/react'
import { FoldingGroup } from '../../../folding-group'
import { ScorecardRow } from '../../../environments/tabs/overview/components/scorecard-row'
import type { DeliveryMetric } from '../../../environments/tabs/overview/utils/delivery-metrics'

/** How the environment delivered over the last 30 days: its four figures, each with where it stands among the bands,
 *  good, worth a look or trouble. */
export function DeliveryPanel({ metrics }: { metrics: DeliveryMetric[] }) {
  return (
    <FoldingGroup label="Delivery, last 30 days" isOnPage>
      <Box as="ul" listStyleType="none" sx={{ containerType: 'inline-size' }}>
        {metrics.map((metric) => (
          <ScorecardRow key={metric.key} metric={metric} />
        ))}
      </Box>
    </FoldingGroup>
  )
}
