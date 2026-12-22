import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { FoldingGroup } from '../../../folding-group'
import { ScorecardRow } from '../../../environments/tabs/overview/components/scorecard-row'
import type { DeliveryMetric } from '../../../environments/tabs/overview/utils/delivery-metrics'

interface Props {
  metrics: DeliveryMetric[]
  /** Over which window, and of what: an environment's last 30 days by default. */
  label?: string
  action?: ReactNode
}

/** How an environment delivered over a window: its four figures, each with where it stands among the bands, good,
 *  worth a look or trouble. */
export function DeliveryPanel({ metrics, label = 'Delivery, last 30 days', action }: Props) {
  return (
    <FoldingGroup label={label} isOnPage action={action}>
      <Box as="ul" listStyleType="none" sx={{ containerType: 'inline-size' }}>
        {metrics.map((metric) => (
          <ScorecardRow key={metric.key} metric={metric} />
        ))}
      </Box>
    </FoldingGroup>
  )
}
