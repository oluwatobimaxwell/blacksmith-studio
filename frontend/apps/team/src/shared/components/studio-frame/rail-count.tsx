import { Text } from '@blacksmith/ui-kit'
import type { RailBadge } from './utils'

/** A small number at the corner of a rail icon. */
export function RailCount({ count, tone = 'accent' }: RailBadge) {
  return (
    <Text
      as="span"
      aria-hidden
      position="absolute"
      top="2px"
      right="2px"
      minW="16px"
      h="16px"
      px="3px"
      borderRadius="full"
      bg={tone}
      color="accent.contrast"
      fontSize="10px"
      fontWeight={600}
      lineHeight="16px"
      textAlign="center"
      pointerEvents="none"
    >
      {count}
    </Text>
  )
}
