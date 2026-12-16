import { Box, Center, Flex } from '@chakra-ui/react'
import { MessageSquareText } from 'lucide-react'
import { Markdown, Text } from '@blacksmith/ui-kit'
import { TypingCaret } from './typing-caret'

interface Props {
  text: string
  /** Whether a step follows, which draws the line down to it. */
  hasNext: boolean
  /** Still being written: shown as it comes, with a caret, rather than set as markdown. */
  isTyping?: boolean
}

/** Something the agent said, in its own words, on the same timeline as what it did. */
export function SaidLine({ text, hasNext, isTyping = false }: Props) {
  return (
    <Flex gap="sm" minW={0}>
      <Flex direction="column" align="center" flexShrink={0}>
        <Center boxSize="22px" borderRadius="full" bg="accent.soft" color="accent.text">
          <MessageSquareText size={11} strokeWidth={2} aria-hidden />
        </Center>
        {hasNext && <Box flex={1} w="1px" bg="border.subtle" />}
      </Flex>
      <Box minW={0} flex={1} pb={hasNext ? 'md' : 0} pt="2px">
        {isTyping ? (
          <Text fontSize="13px" color="ink" lineHeight="1.6" whiteSpace="pre-wrap" wordBreak="break-word">
            {text}
            <TypingCaret />
          </Text>
        ) : (
          <Markdown
            fontSize="13px"
            color="ink"
            lineHeight="1.6"
            wordBreak="break-word"
            sx={{ '& p': { mb: 'xs' }, '& > :last-child': { mb: 0 } }}
          >
            {text}
          </Markdown>
        )}
      </Box>
    </Flex>
  )
}
