import { Box } from '@chakra-ui/react'
import { Check } from 'lucide-react'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'
import type { SwitcherItem } from './switcher'

interface SwitcherRowProps {
  item: SwitcherItem
  isActive: boolean
  isHighlighted: boolean
  onSelect: () => void
}

/** One pickable row of a switcher's list; a disabled one is shown dimmed and does nothing. */
export function SwitcherRow({ item, isActive, isHighlighted, onSelect }: SwitcherRowProps) {
  return (
    <Flex
      as="button"
      type="button"
      data-highlighted={isHighlighted || undefined}
      align="center"
      gap="sm"
      px="md"
      py="sm"
      textAlign="left"
      layerStyle="menuRow"
      disabled={item.isDisabled}
      aria-disabled={item.isDisabled || undefined}
      opacity={item.isDisabled ? 0.5 : undefined}
      cursor={item.isDisabled ? 'not-allowed' : undefined}
      onClick={item.isDisabled ? undefined : onSelect}
    >
      {item.avatar && <Box flexShrink={0}>{item.avatar}</Box>}
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        <Flex align="center" gap="xs">
          <Text fontSize="13px" fontWeight={500} noOfLines={1}>
            {item.label}
          </Text>
          {item.badge}
        </Flex>
        {item.description && (
          <Text variant="muted" fontSize="11.5px" noOfLines={1}>
            {item.description}
          </Text>
        )}
      </Flex>
      {item.trailing && (
        <Flex align="center" flexShrink={0}>
          {item.trailing}
        </Flex>
      )}
      {isActive && (
        <Box color="brand" flexShrink={0}>
          <Check size={14} aria-hidden />
        </Box>
      )}
    </Flex>
  )
}
