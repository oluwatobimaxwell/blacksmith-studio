import { Flex } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'

interface Props {
  names: string[]
  open: string | null
  onOpen: (name: string) => void
}

/** A workbook's sheets along the bottom, as a spreadsheet keeps them, the open one raised. */
export function SheetTabs({ names, open, onOpen }: Props) {
  return (
    <Flex
      role="tablist"
      aria-label="Sheets"
      gap="2px"
      px="sm"
      py="xs"
      borderTop="1px solid"
      borderColor="border.subtle"
      overflowX="auto"
      flexShrink={0}
    >
      {names.map((name) => {
        const isOpen = name === open
        return (
          <Flex
            key={name}
            as="button"
            type="button"
            role="tab"
            aria-selected={isOpen}
            onClick={() => onOpen(name)}
            px="sm"
            py="4px"
            borderRadius="md"
            bg={isOpen ? 'surface.subtle' : 'transparent'}
            color={isOpen ? 'ink' : 'ink.muted'}
            _hover={{ color: 'ink' }}
            flexShrink={0}
          >
            <Text as="span" fontSize="12px" fontWeight={isOpen ? 600 : 500} color="inherit">
              {name}
            </Text>
          </Flex>
        )
      })}
    </Flex>
  )
}
