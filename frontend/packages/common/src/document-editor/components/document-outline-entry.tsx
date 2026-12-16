import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { DocumentOutlineItem } from '../types'
import { DocumentOutlineStateIcon } from './document-outline-state-icon'

interface DocumentOutlineEntryProps {
  item: DocumentOutlineItem
  isActive: boolean
  onSelect: () => void
}

/** One section in the outline: whether it is written, a bar along the rail while it is the one being read. */
export function DocumentOutlineEntry({ item, isActive, onSelect }: DocumentOutlineEntryProps) {
  return (
    <Box
      as="button"
      type="button"
      onClick={onSelect}
      aria-current={isActive ? 'location' : undefined}
      w="full"
      textAlign="left"
      py="xs"
      minH="32px"
      pl="md"
      pr="xs"
      ml="-1px"
      borderLeft="2px solid"
      borderColor={isActive ? 'accent' : 'transparent'}
      color={isActive ? 'ink' : 'ink.muted'}
      transition="color 120ms ease, border-color 120ms ease"
      _hover={{ color: 'ink' }}
      _focusVisible={{ outline: 'none', color: 'ink', bg: 'surface.subtle' }}
    >
      <Flex align="center" gap="sm">
        <Box
          as="span"
          flexShrink={0}
          display="inline-flex"
          color={item.hasError ? 'danger' : item.isComplete ? 'success' : 'ink.faint'}
        >
          <DocumentOutlineStateIcon item={item} />
        </Box>
        <Text fontSize="13px" fontWeight={isActive ? 600 : 500} color="inherit" noOfLines={1} flex={1}>
          {item.label}
        </Text>
        {item.hint != null && (
          <Text fontSize="12px" color="ink.faint" flexShrink={0}>
            {item.hint}
          </Text>
        )}
      </Flex>
    </Box>
  )
}
