import { HStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { Kbd } from '../../kbd'

const HINTS = [
  { keys: ['↑', '↓'], label: 'navigate' },
  { keys: ['↵'], label: 'open' },
  { keys: ['⌘', '↵'], label: 'new tab' },
]

/**
 * The shortcuts stay on screen rather than living in a help menu —
 * a palette is a keyboard surface, and the second row of keys is the
 * part nobody discovers by guessing.
 */
export function PaletteFooter() {
  return (
    <Flex
      align="center"
      justify="space-between"
      gap="md"
      flexShrink={0}
      px="md"
      h="42px"
      // Rows are positioned, so a static footer paints underneath the
      // last one clipped by the scroll port.
      position="relative"
      zIndex={1}
      borderTop="1px solid"
      borderColor="border.subtle"
      bg="surface.canvas"
    >
      <HStack spacing="md" display={{ base: 'none', sm: 'flex' }}>
        {HINTS.map((hint) => (
          <Flex key={hint.label} align="center" gap="xs">
            {hint.keys.map((key) => (
              <Kbd key={key}>{key}</Kbd>
            ))}
            <Text as="span" fontSize="11px" color="ink.faint">
              {hint.label}
            </Text>
          </Flex>
        ))}
      </HStack>
    </Flex>
  )
}
