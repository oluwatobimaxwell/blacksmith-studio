import { Flex, Text } from '@blacksmith/ui-kit'

/** A balance in large figures, with what it is counted in beside it. */
export function BalanceFigure({ value, unit }: { value: string; unit?: string }) {
  return (
    <Flex align="baseline" gap="sm">
      <Text
        fontSize="28px"
        fontWeight="500"
        color="ink"
        lineHeight="1"
        letterSpacing="-0.02em"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {value}
      </Text>
      {unit && (
        <Text fontSize="14px" color="ink.muted">
          {unit}
        </Text>
      )}
    </Flex>
  )
}
