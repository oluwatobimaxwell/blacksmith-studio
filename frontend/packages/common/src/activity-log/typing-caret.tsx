import { Box } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'

const blink = keyframes`
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
`

/** The cursor at the end of text still being written. */
export function TypingCaret() {
  return (
    <Box
      as="span"
      display="inline-block"
      w="7px"
      h="14px"
      ml="2px"
      verticalAlign="text-bottom"
      bg="ink.muted"
      animation={`${blink} 1s step-end infinite`}
      aria-hidden
    />
  )
}
