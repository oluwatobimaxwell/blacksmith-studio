import { Box } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'

/** At the top of a thread's card in the Comments panel: the words it is about. */
export function CommentThreadQuote({ quote }: { quote: string }) {
  return (
    <Box borderLeft="2px solid" borderColor="border" pl="sm" mr="lg">
      <Text fontSize="12.5px" lineHeight="1.5" color="ink.subtle" noOfLines={2}>
        {quote}
      </Text>
    </Box>
  )
}
