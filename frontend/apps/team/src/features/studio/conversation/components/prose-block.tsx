import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import { Markdown, Text } from '@blacksmith/ui-kit'
import { TypingCaret } from '@/shared/components/activity-log'
import { PROSE_COMPONENTS, PROSE_SX } from '../utils/prose-markdown'

interface Props {
  text: string
  /** Still being written: shown as it comes, with a caret, rather than set as markdown. */
  isTyping: boolean
}

/** What an agent said, in its own words. */
export const ProseBlock = memo(function ProseBlock({ text, isTyping }: Props) {
  if (isTyping) {
    return (
      <Text fontSize="14px" lineHeight="1.65" color="ink" whiteSpace="pre-wrap" wordBreak="break-word">
        {text}
        <TypingCaret />
      </Text>
    )
  }
  return (
    <Box fontSize="14px" lineHeight="1.65" color="ink" wordBreak="break-word">
      <Markdown components={PROSE_COMPONENTS} sx={PROSE_SX}>
        {text}
      </Markdown>
    </Box>
  )
})
