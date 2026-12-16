import { useState } from 'react'
import { Box, HStack } from '@chakra-ui/react'
import { MessageSquareText } from 'lucide-react'
import { Button } from '../../../atoms/button'
import { Text } from '../../../atoms/text'
import type { ConversationQuote } from '../types'

const LONG_QUOTE = 180

/** Words a message is about, above it: what they are, then the words with a marker beside them, folded when long. */
export function QuoteBlock({ quote }: { quote: ConversationQuote }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Box
      w="full"
      mb="sm"
      px="sm"
      py="xs"
      borderRadius="lg"
      bg="surface.sunken"
      border="1px solid"
      borderColor="border.subtle"
    >
      <HStack spacing="6px" color="ink.faint" mb="4px">
        <MessageSquareText size={12} aria-hidden />
        <Text as="span" fontSize="11.5px" fontWeight={600} color="inherit">
          {quote.label}
        </Text>
      </HStack>
      <Box borderLeft="2px solid" borderColor="yellow.400" pl="sm">
        <Text
          fontSize="13px"
          lineHeight="1.55"
          color="ink.subtle"
          whiteSpace="pre-wrap"
          wordBreak="break-word"
          noOfLines={isOpen ? undefined : 3}
        >
          {quote.text}
        </Text>
      </Box>
      {quote.text.length > LONG_QUOTE && (
        <Button size="xs" variant="subtle" h="auto" px={0} mt="4px" ml="sm" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? 'Show less' : 'Show all'}
        </Button>
      )}
    </Box>
  )
}
