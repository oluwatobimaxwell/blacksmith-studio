import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  value: number | string
  label: string
  tone?: 'accent' | 'warning' | 'danger'
}

/** One small figure and what it counts — the shape every stat in the
 *  overview's bands takes. */
export function Figure({ value, label, tone }: Props) {
  return (
    <Box minW={0}>
      <Text
        fontFamily="mono"
        fontSize="18px"
        fontWeight="500"
        color={tone ?? 'ink'}
        lineHeight="1"
        letterSpacing="-0.02em"
      >
        {typeof value === 'number' ? value.toLocaleString() : value}
      </Text>
      <Text fontSize="11px" color="ink.muted" mt="6px" noOfLines={1}>
        {label}
      </Text>
    </Box>
  )
}
