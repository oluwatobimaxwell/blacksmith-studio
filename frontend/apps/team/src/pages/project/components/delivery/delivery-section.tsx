import { Grid, SimpleGrid } from '@chakra-ui/react'
import { Alert, Flex, Skeleton } from '@blacksmith/ui-kit'
import { DateRangeMenu } from '@blacksmith/common/date-range-menu'
import { useDelivery } from '../../hooks'
import { DeliveryFigure } from './delivery-figure'
import { DeliveryScorecard } from './delivery-scorecard'
import { ReviewCard } from './review-card'
import { ThroughputCard } from './throughput-card'
import { VelocityCard } from './velocity-card'
import { byPage } from '@/shared/utils'

/** How the project ships over the window picked: the window's four figures, each with its change on the period before
 *  when it changed; how production deployed, judged against the bands; then throughput beside how reviews end, and
 *  velocity per sprint. */
export function DeliverySection() {
  const { range, dashboard, figures, production, infrastructuresHref, errorMessage } = useDelivery()
  if (errorMessage) return <Alert intent="danger">{errorMessage}</Alert>
  if (!dashboard) return <Skeleton h="260px" borderRadius="xl" />
  return (
    <Flex direction="column" gap="xl">
      <Flex as="section" aria-label="Delivery" direction="column" gap="md">
        <Flex justify="flex-end">
          <DateRangeMenu range={range} variant="subtle" />
        </Flex>
        <SimpleGrid
          sx={byPage({
            base: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
            md: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' },
          })}
          spacingX="lg"
          spacingY="lg"
        >
          {figures.map((figure) => (
            <DeliveryFigure key={figure.key} figure={figure} />
          ))}
        </SimpleGrid>
      </Flex>
      <DeliveryScorecard production={production} infrastructuresHref={infrastructuresHref} />
      <Grid
        sx={byPage({
          base: { gridTemplateColumns: 'minmax(0, 1fr)' },
          lg: { gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' },
        })}
        gap="xl"
      >
        <ThroughputCard points={dashboard.flow.throughput} granularity={dashboard.granularity} />
        <ReviewCard outcomes={dashboard.code.review_outcomes} />
      </Grid>
      <VelocityCard velocity={dashboard.delivery.velocity} />
    </Flex>
  )
}
