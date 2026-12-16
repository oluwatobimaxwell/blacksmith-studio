import { SimpleGrid } from '@chakra-ui/react'
import { Flex, Surface, Text } from '@blacksmith/ui-kit'
import { EDITORS } from '../utils'

/**
 * The editors we suggest, as tiles.
 *
 * The mark carries the tile, because that is what somebody recognises
 * before they have read anything: an apprentice who has installed one
 * of these knows the logo and not the wording. So it is the size of a
 * thing you look at rather than a bullet beside a label, and the name
 * sits under it.
 *
 * Links rather than decoration. "Open it in your editor" assumes an
 * editor, and somebody on their first repository may not have one —
 * the useful thing to hand them is where to get one.
 *
 * Colour is set once on the link and inherited: both icon sets draw
 * in `currentColor`, so one `_hover` lights the mark and the name
 * together. An earlier pass used Chakra's `role="group"` for that,
 * which overwrites the anchor's own role — the tile stopped being a
 * link to everything that reads roles, screen readers included.
 */
export function EditorSuggestions() {
  return (
    <SimpleGrid columns={{ base: 2, sm: 4 }} spacing="sm">
      {EDITORS.map(({ name, href, icon: Icon }) => (
        <Surface
          as="a"
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          display="block"
          borderRadius="lg"
          color="ink.muted"
          px="sm"
          py="md"
          textAlign="center"
          transition="border-color 0.14s ease, background 0.14s ease, color 0.14s ease"
          _hover={{
            bg: 'surface.subtle',
            borderColor: 'border',
            color: 'ink',
            textDecoration: 'none',
          }}
          _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
        >
          <Flex direction="column" align="center" gap="sm">
            <Icon size={26} aria-hidden />
            <Text as="span" fontSize="12px" fontWeight={500} color="inherit" noOfLines={1}>
              {name}
            </Text>
          </Flex>
        </Surface>
      ))}
    </SimpleGrid>
  )
}
