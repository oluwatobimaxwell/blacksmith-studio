import { Flex, Text } from '@blacksmith/ui-kit'

/** One series' key under a chart: a short stroke in its colour and its name. */
export function ChartLegend({ color, label }: { color: string; label: string }) {
  return (
    <Flex align="center" gap="xs">
      <Flex w="10px" h="2px" borderRadius="full" bg={color} />
      <Text as="span" fontSize="12px" color="ink.muted">
        {label}
      </Text>
    </Flex>
  )
}
