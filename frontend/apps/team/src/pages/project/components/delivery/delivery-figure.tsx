import { Flex, Text } from '@blacksmith/ui-kit'
import type { DeliveryFigure as Figure } from '../../utils'
import { DeliveryDelta } from './delivery-delta'

/** One headline figure in the section's head: its name, its value, what it is made of, and its change on the period
 *  before, only when it changed. */
export function DeliveryFigure({ figure }: { figure: Figure }) {
  return (
    <Flex direction="column" gap="2px" minW={0}>
      <Text as="span" fontSize="13px" color="ink.muted">
        {figure.label}
      </Text>
      <Text
        as="span"
        fontSize="24px"
        fontWeight={500}
        letterSpacing="-0.02em"
        lineHeight="1.1"
        color="ink"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {figure.value}
      </Text>
      <Text as="span" fontSize="13px" color="ink.faint">
        {figure.note}
      </Text>
      {figure.delta && figure.delta.tone !== 'flat' && <DeliveryDelta delta={figure.delta} />}
    </Flex>
  )
}
