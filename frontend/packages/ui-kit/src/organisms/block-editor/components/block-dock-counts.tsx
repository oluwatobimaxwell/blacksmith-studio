import { Box } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'
import type { TextCounts } from '../utils/text-counts'
import { textCountLines } from '../utils/text-count-lines'

/** The top of the floating bar's "more" menu: the doc's words and characters, and the selection's share of them. */
export function BlockDockCounts({ counts }: { counts: TextCounts | null }) {
  if (!counts) return null
  const [words, characters] = textCountLines(counts)
  return (
    <Box px="sm" pt="xs" pb="sm" mb="xs" borderBottomWidth="1px" borderColor="border">
      <Text variant="muted" fontSize="12.5px">
        {words}
      </Text>
      <Text variant="muted" fontSize="12.5px">
        {characters}
      </Text>
    </Box>
  )
}
