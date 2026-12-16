import { Flex, Box } from '@chakra-ui/react'
import { Text } from '../../atoms/text'

const STEPS = [0, 1, 2, 3, 4] as const

/** "Fewer" to "More", one swatch per step of the heatmap. */
export function HeatmapLegend() {
  return (
    <Flex justify="flex-end" align="center" gap="6px" aria-hidden>
      <Text as="span" fontSize="11px" color="ink.muted">
        Fewer
      </Text>
      {STEPS.map((step) => (
        <Box key={step} boxSize="12px" borderRadius="3px" bg={`heat.${step}`} />
      ))}
      <Text as="span" fontSize="11px" color="ink.muted">
        More
      </Text>
    </Flex>
  )
}
