import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** How a written artifact starts, small, as the picture on its card; it fades out where the card cuts it. */
export function DocExcerpt({ text }: { text: string }) {
  return (
    <Box
      w="full"
      h="full"
      px="md"
      pt="md"
      overflow="hidden"
      aria-hidden
      sx={{ maskImage: 'linear-gradient(to bottom, black 45%, transparent)' }}
    >
      <Text as="span" display="block" fontSize="11px" lineHeight="1.55" color="ink.muted" whiteSpace="pre-line">
        {text}
      </Text>
    </Box>
  )
}
