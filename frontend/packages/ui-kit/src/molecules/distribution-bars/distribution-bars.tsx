import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'

export interface DistributionBar {
  /** Stable key, and the short handle on the left when `handle` is
   *  not given — "L2", "todo". */
  id: string
  /** The mono handle at the head of the row. Omit for a row whose
   *  label is enough. */
  handle?: ReactNode
  label: ReactNode
  value: number
  /** Colour of the fill, for the row worth noticing. Defaults to
   *  `accent`. */
  tone?: 'accent' | 'warning' | 'danger' | 'ink'
}

export interface DistributionBarsProps {
  bars: DistributionBar[]
  /** What a full bar means. `peak` scales against the fullest row, so
   *  the shape reads even when the numbers are small; a number scales
   *  against that total, so the bars are shares of one thing. */
  scale?: 'peak' | number
  /** Width of the label column at `sm`+. Below it the labels hide and
   *  the handles carry the row. */
  labelWidth?: string
  /** Keep the labels on a phone too, for rows with no handle to carry them. */
  isLabelAlwaysShown?: boolean
}

const FILL: Record<NonNullable<DistributionBar['tone']>, string> = {
  accent: 'brand',
  warning: 'warning',
  danger: 'danger',
  ink: 'ink.subtle',
}

/**
 * A run of labelled bars — a distribution, read down rather than
 * across.
 *
 * Rows with nothing in them keep their track, because a rung nobody
 * is on and a lane nobody is in are the gaps worth seeing; a chart
 * that drops its empty rows changes shape every time the last one
 * leaves.
 *
 * The count beside each bar is the fact. The bar is only there to
 * make the shape legible at a glance, which is why it scales against
 * the fullest row by default: five rows of two, three and one render
 * as a shape rather than three slivers.
 */
export function DistributionBars({
  bars,
  scale = 'peak',
  labelWidth = '120px',
  isLabelAlwaysShown = false,
}: DistributionBarsProps) {
  const peak = scale === 'peak' ? Math.max(...bars.map((bar) => bar.value), 0) : scale

  return (
    <Flex direction="column" gap="sm">
      {bars.map((bar) => (
        <BarRow key={bar.id} bar={bar} peak={peak} labelWidth={labelWidth} isLabelAlwaysShown={isLabelAlwaysShown} />
      ))}
    </Flex>
  )
}

function BarRow({
  bar,
  peak,
  labelWidth,
  isLabelAlwaysShown,
}: {
  bar: DistributionBar
  peak: number
  labelWidth: string
  isLabelAlwaysShown: boolean
}) {
  const isEmpty = bar.value === 0
  const share = peak > 0 ? bar.value / peak : 0

  return (
    <Flex align="center" gap="md" minW={0}>
      {bar.handle && (
        <Text
          as="span"
          fontFamily="mono"
          fontSize="12px"
          fontWeight={600}
          color={isEmpty ? 'ink.faint' : 'ink'}
          w="22px"
          flexShrink={0}
        >
          {bar.handle}
        </Text>
      )}

      <Text
        as="span"
        fontSize="11.5px"
        color="ink.faint"
        w={labelWidth}
        flexShrink={0}
        noOfLines={1}
        display={{ base: isLabelAlwaysShown ? 'block' : 'none', sm: 'block' }}
      >
        {bar.label}
      </Text>

      <Box flex="1" h="8px" borderRadius="sm" bg="surface.subtle" minW={0}>
        <Box
          h="8px"
          borderRadius="sm"
          bg={isEmpty ? 'transparent' : FILL[bar.tone ?? 'accent']}
          w={`${Math.round(share * 100)}%`}
          // A row with something in it is always visible, however
          // small its share.
          minW={bar.value > 0 ? '6px' : undefined}
        />
      </Box>

      <Text
        as="span"
        fontFamily="mono"
        fontSize="12px"
        color={isEmpty ? 'ink.faint' : 'ink.subtle'}
        w="32px"
        textAlign="right"
        flexShrink={0}
      >
        {bar.value.toLocaleString()}
      </Text>
    </Flex>
  )
}
