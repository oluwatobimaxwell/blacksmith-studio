import { Box } from '@chakra-ui/react'
import { Markdown, Text } from '@blacksmith/ui-kit'

interface Props {
  value: string
  /** Names what opens, for a screen reader. */
  label: string
  placeholder?: string
  onOpen: () => void
}

/** Formatted writing kept short in the document: its first few lines, fading where it is cut, and the whole of it in a
 *  big editor on a click, to read or change. */
export function DocumentRichPreview({ value, label, placeholder, onOpen }: Props) {
  const text = value.trim()
  return (
    <Box
      as="button"
      type="button"
      aria-label={`Open ${label}`}
      onClick={onOpen}
      display="block"
      w="full"
      textAlign="left"
      mx="-sm"
      px="sm"
      py="xs"
      borderRadius="md"
      transition="background 120ms ease"
      _hover={{ bg: 'surface.raised' }}
    >
      {text ? (
        <Box
          maxH="4.9em"
          overflow="hidden"
          fontSize="13.5px"
          color="ink.muted"
          sx={{
            maskImage: 'linear-gradient(to bottom, black 60%, transparent)',
            '& p': { marginBottom: '0 !important' },
          }}
        >
          <Markdown>{text}</Markdown>
        </Box>
      ) : (
        <Text fontSize="13.5px" color="ink.faint">
          {placeholder}
        </Text>
      )}
    </Box>
  )
}
