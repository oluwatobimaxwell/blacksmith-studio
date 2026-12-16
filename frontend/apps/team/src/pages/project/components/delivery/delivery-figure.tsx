import { Flex, Text } from '@blacksmith/ui-kit'
import type { DeliveryFigure as Figure } from '../../utils'
import { DeliveryDelta } from './delivery-delta'
import { byPage } from '@/shared/utils'

/** One headline figure in the section's head: its name, its value, what it is made of, and its change on the period
 *  before. */
export function DeliveryFigure({ figure }: { figure: Figure }) {
  return (
    <Flex
      direction="column"
      gap="xs"
      minW={0}
      py="xs"
      sx={byPage({ base: { px: 0, borderLeftWidth: 0 }, md: { px: 'lg', borderLeftWidth: '1px' } })}
      borderColor="border.subtle"
      _first={{ pl: 0, borderLeftWidth: 0 }}
    >
      <Text as="span" fontSize="12.5px" color="ink.muted">
        {figure.label}
      </Text>
      <Text
        as="span"
        fontSize="32px"
        fontWeight={600}
        letterSpacing="-0.03em"
        lineHeight="1.1"
        color="ink"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {figure.value}
      </Text>
      <Text as="span" fontSize="12px" color="ink.faint">
        {figure.note}
      </Text>
      {figure.delta && <DeliveryDelta delta={figure.delta} />}
    </Flex>
  )
}
