import { Grid } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { DeliveryMetric } from '../utils/delivery-metrics'
import { MetricTrendText } from './metric-trend-text'
import { BandMeter } from './band-meter'

/** Three columns once the list is wide enough; below that, the name beside the value with the meter under both. */
const WIDE = '@container (min-width: 520px)'

/** One production figure across the scorecard: its name and what is behind it, its value with its change on the period
 *  before, and where it stands among the bands. Laid out by the width of its list, which is the container, not of the
 *  screen: a panel open beside the page narrows it on any screen. */
export function ScorecardRow({ metric }: { metric: DeliveryMetric }) {
  return (
    <Grid
      as="li"
      alignItems="center"
      columnGap="lg"
      rowGap="sm"
      py="md"
      borderTopWidth="1px"
      borderColor="border.subtle"
      _first={{ borderTopWidth: 0 }}
      sx={{
        gridTemplateColumns: 'minmax(0, 1fr) auto',
        [WIDE]: { gridTemplateColumns: 'minmax(0, 1fr) minmax(160px, auto) 180px' },
      }}
    >
      <Flex direction="column" gap="2px" minW={0}>
        <Text as="span" fontSize="13.5px" fontWeight={500} color="ink">
          {metric.label}
        </Text>
        <Text as="span" fontSize="12px" color="ink.faint" noOfLines={1}>
          {metric.note}
        </Text>
      </Flex>
      <Flex
        align="baseline"
        gap="sm"
        whiteSpace="nowrap"
        sx={{ justifyContent: 'flex-end', [WIDE]: { justifyContent: 'flex-start' } }}
      >
        <Text
          as="span"
          fontSize="20px"
          fontWeight={600}
          letterSpacing="-0.02em"
          color="ink"
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {metric.value}
        </Text>
        {metric.trend && <MetricTrendText trend={metric.trend} />}
      </Flex>
      <Flex w="full" sx={{ gridColumn: '1 / -1', [WIDE]: { gridColumn: 'auto' } }}>
        <BandMeter tone={metric.tone} />
      </Flex>
    </Grid>
  )
}
