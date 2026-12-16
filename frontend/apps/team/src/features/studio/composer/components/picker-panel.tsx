import type { ReactNode, RefObject } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, SearchInput } from '@blacksmith/ui-kit'

interface Props {
  /** The search box, which the popover puts the cursor in as it opens. */
  searchRef: RefObject<HTMLInputElement | null>
  query: string
  onQuery: (query: string) => void
  placeholder: string
  /** What the list is, to a screen reader. */
  label: string
  /** The list, kept scrolled to the one marked. */
  listRef: RefObject<HTMLDivElement | null>
  children: ReactNode
  /** The keys that work, along its foot. */
  hints: ReactNode
}

/** A picker opened from the composer, the quick actions or the files: a search over the top, the list under it, and
 *  the keys that work along its foot. */
export function PickerPanel({ searchRef, query, onQuery, placeholder, label, listRef, children, hints }: Props) {
  return (
    <Flex direction="column">
      <Box p="sm" borderBottom="1px solid" borderColor="border.subtle">
        <SearchInput
          ref={searchRef}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onClear={() => onQuery('')}
          placeholder={placeholder}
          aria-label={placeholder}
          variant="filled"
        />
      </Box>
      <Box ref={listRef} role="listbox" aria-label={label} maxH="360px" overflowY="auto" p="xs">
        {children}
      </Box>
      <Flex align="center" gap="md" px="md" py="sm" borderTop="1px solid" borderColor="border.subtle" color="ink.faint">
        {hints}
      </Flex>
    </Flex>
  )
}
