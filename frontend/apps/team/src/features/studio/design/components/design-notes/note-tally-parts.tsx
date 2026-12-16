import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { unresolvedParts, type DesignNoteTally } from '../../utils/design-note-tally'

/** Where the notes not yet resolved stand, as a dot and a count for each state, or that all are resolved. */
export function NoteTallyParts({ tally }: { tally: DesignNoteTally }) {
  const parts = unresolvedParts(tally)
  return (
    <Flex align="center" gap="md" sx={{ fontVariantNumeric: 'tabular-nums' }}>
      {parts.length === 0 ? (
        <Text fontSize="12px" color="success">
          All resolved
        </Text>
      ) : (
        parts.map((part) => (
          <Flex key={part.label} align="center" gap="5px">
            <Box aria-hidden w="6px" h="6px" borderRadius="full" bg={part.dot} />
            <Text as="span" fontSize="12px" color="ink.muted">
              {part.count} {part.label}
            </Text>
          </Flex>
        ))
      )}
    </Flex>
  )
}
