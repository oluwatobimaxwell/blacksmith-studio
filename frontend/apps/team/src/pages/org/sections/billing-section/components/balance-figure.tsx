import { Flex, Text } from '@blacksmith/ui-kit'

/** A balance in large figures, with what it is counted in beside it. */
export function BalanceFigure({ value, unit }: { value: string; unit?: string }) {
  return (
    <Flex align="baseline" gap="sm">
      <Text fontFamily="mono" fontSize="32px" fontWeight="500" color="ink" lineHeight="1" letterSpacing="-0.02em">
        {value}
      </Text>
      {unit && (
        <Text fontSize="13px" color="ink.muted">
          {unit}
        </Text>
      )}
    </Flex>
  )
}
