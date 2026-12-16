import { X } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { QueryChip } from '../utils'

interface PaletteFilterChipProps {
  chip: QueryChip
  onRemove: () => void
}

/**
 * A parsed operator, drawn where it was typed. Accent-toned because a
 * filter is the one thing in the input that changes what the results
 * mean — everything else there is just words.
 */
export function PaletteFilterChip({ chip, onRemove }: PaletteFilterChipProps) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onRemove}
      align="center"
      gap="xs"
      flexShrink={0}
      h="26px"
      pl="sm"
      pr="xs"
      borderRadius="sm"
      bg="accent.soft"
      border="1px solid"
      borderColor="accent.line"
      color="accent.text"
      aria-label={`Remove filter: ${chip.label}`}
      _hover={{ borderColor: 'accent' }}
      transition="border-color 0.12s ease"
    >
      <Text as="span" fontSize="12px" fontWeight={500} color="accent.text" whiteSpace="nowrap">
        {chip.label}
      </Text>
      <X size={12} strokeWidth={2.2} aria-hidden />
    </Flex>
  )
}
