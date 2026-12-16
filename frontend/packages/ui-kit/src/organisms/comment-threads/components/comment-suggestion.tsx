import { HStack, VStack } from '@chakra-ui/react'
import { Check, X } from 'lucide-react'
import { Button } from '../../../atoms/button'
import { Text } from '../../../atoms/text'
import type { SuggestionView } from '../types'

/** A change suggested in a thread, under its comments: accepting or rejecting it, and what it does where the artifact
 *  does not show it in place. */
export function CommentSuggestion({ suggestion }: { suggestion: SuggestionView }) {
  return (
    <VStack
      align="stretch"
      spacing="xs"
      p="sm"
      borderRadius="md"
      bg="surface.sunken"
      onClick={(event) => event.stopPropagation()}
    >
      <Text as="span" variant="muted" fontSize="11.5px" fontWeight={600}>
        {suggestion.change ? 'Suggested edit' : 'Suggested edit, shown in the text'}
      </Text>
      {suggestion.change && (
        <Text as="div" fontSize="13px" lineHeight="1.5">
          {suggestion.change}
        </Text>
      )}
      <HStack spacing="xs" pt="2px">
        <Button size="xs" variant="primary" leftIcon={<Check size={12} aria-hidden />} onClick={suggestion.onAccept}>
          Accept
        </Button>
        <Button size="xs" variant="subtle" leftIcon={<X size={12} aria-hidden />} onClick={suggestion.onReject}>
          Reject
        </Button>
      </HStack>
    </VStack>
  )
}
