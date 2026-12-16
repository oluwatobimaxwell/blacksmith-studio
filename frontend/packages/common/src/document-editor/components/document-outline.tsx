import { Box, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { DocumentOutlineItem } from '../types'
import { DocumentOutlineEntry } from './document-outline-entry'

interface DocumentOutlineProps {
  items: DocumentOutlineItem[]
  activeId: string | null
  onSelect: (id: string) => void
}

/** Every section of the document on a rail, the one being read marked, each a jump to it. */
export function DocumentOutline({ items, activeId, onSelect }: DocumentOutlineProps) {
  return (
    <VStack as="nav" aria-label="Sections" align="stretch" spacing="sm">
      <Text variant="eyebrow">Contents</Text>
      <Box borderLeft="1px solid" borderColor="border.subtle">
        {items.map((item) => (
          <DocumentOutlineEntry
            key={item.id}
            item={item}
            isActive={item.id === activeId}
            onSelect={() => onSelect(item.id)}
          />
        ))}
      </Box>
    </VStack>
  )
}
