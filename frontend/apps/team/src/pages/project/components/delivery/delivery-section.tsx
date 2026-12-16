import { Grid, SimpleGrid } from '@chakra-ui/react'
import { Alert, Flex, Skeleton } from '@blacksmith/ui-kit'
import { DateRangeMenu } from '@blacksmith/common/date-range-menu'
import { useDelivery } from '../../hooks'
import { SectionHero } from '@blacksmith/common/section-hero'
import { DeliveryFigure } from './delivery-figure'
import { DeliveryScorecard } from './delivery-scorecard'
import { ReviewCard } from './review-card'
import { ThroughputCard } from './throughput-card'
import { VelocityCard } from './velocity-card'
import { byPage } from '@/shared/utils'

/** How the project ships over the window picked: what shipped in a heading, with the window's four figures against the
 *  period before; how production deployed, judged against the bands; then throughput beside how reviews end, and
 *  velocity per sprint. */
export function DeliverySection() {
  const { range, dashboard, figures, summary, production, infrastructuresHref, errorMessage } = useDelivery()
  if (errorMessage) return <Alert intent="danger">{errorMessage}</Alert>
  if (!dashboard || !summary) return <Skeleton h="260px" borderRadius="xl" />
  return (
    <Flex direction="column" gap="lg">
      <SectionHero
        eyebrow="Delivery"
        title={summary.title}
        line={summary.line}
        action={<DateRangeMenu range={range} variant="subtle" />}
      >
        <SimpleGrid
          sx={byPage({
            base: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
            md: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' },
          })}
          spacingX={0}
          spacingY="lg"
          pt="md"
          borderTopWidth="1px"
          borderColor="border.subtle"
        >
          {figures.map((figure) => (
            <DeliveryFigure key={figure.key} figure={figure} />
          ))}
        </SimpleGrid>
      </SectionHero>
      <DeliveryScorecard production={production} infrastructuresHref={infrastructuresHref} />
      <Grid
        sx={byPage({
          base: { gridTemplateColumns: 'minmax(0, 1fr)' },
          lg: { gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' },
        })}
        gap="lg"
      >
        <ThroughputCard points={dashboard.flow.throughput} granularity={dashboard.granularity} />
        <ReviewCard outcomes={dashboard.code.review_outcomes} />
      </Grid>
      <VelocityCard velocity={dashboard.delivery.velocity} />
    </Flex>
  )
}
