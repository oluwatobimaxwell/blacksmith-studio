import { Box } from '@chakra-ui/react'

/** The lines a comment is on, as they read when it was written. */
export function CodeNoteQuote({ quote }: { quote: string }) {
  return (
    <Box
      as="pre"
      fontFamily="mono"
      fontSize="11.5px"
      lineHeight="1.5"
      color="ink.muted"
      bg="surface.subtle"
      borderRadius="md"
      px="sm"
      py="xs"
      maxH="120px"
      overflow="auto"
      whiteSpace="pre"
    >
      {quote}
    </Box>
  )
}
