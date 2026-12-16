import { Flex } from '@chakra-ui/react'
import { Progress, Text } from '@blacksmith/ui-kit'

interface Props {
  label: string
  value: string
  /** What the value is out of, or what goes with it. */
  detail: string
  /** Fills a bar under the value when given. */
  percent?: number
  /** At or past this percent the value turns to a warning, for a measure that can run out. */
  warnAt?: number
}

/** One measure as a tile: its name, a large value, what it is out of, and a bar when it is a share of something. */
export function MetricTile({ label, value, detail, percent, warnAt }: Props) {
  const isHigh = percent !== undefined && warnAt !== undefined && percent >= warnAt

  return (
    <Flex direction="column" gap="xs" p="md" borderRadius="lg" bg="surface.raised" minW={0}>
      <Text variant="eyebrow" color="ink.faint">
        {label}
      </Text>
      <Flex align="baseline" gap="xs" wrap="wrap">
        <Text
          fontSize="20px"
          fontWeight={600}
          lineHeight="short"
          color={isHigh ? 'warning' : 'ink'}
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {value}
        </Text>
        <Text fontSize="12px" color="ink.muted">
          {detail}
        </Text>
      </Flex>
      {percent !== undefined && (
        <Progress value={percent} size="xs" borderRadius="full" mt="xs" aria-label={`${label}: ${value} ${detail}`} />
      )}
    </Flex>
  )
}
