import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import type { TerminalColor, TerminalSegment } from '../utils/terminal-segment'

interface Props {
  segments: TerminalSegment[]
  /** The terminal's colours for the page's mode. */
  colors: Record<TerminalColor, string>
}

/** One line of a command's output, in the colours a terminal would draw it. */
export const LogLine = memo(function LogLine({ segments, colors }: Props) {
  return (
    <Box as="div" whiteSpace="pre-wrap" wordBreak="break-word" minH="1.6em">
      {segments.map((segment, index) => (
        <Box
          as="span"
          key={index}
          color={segment.color ? colors[segment.color] : segment.dim ? 'ink.faint' : undefined}
          fontWeight={segment.bold ? 700 : undefined}
          opacity={segment.dim && segment.color ? 0.7 : undefined}
        >
          {segment.text}
        </Box>
      ))}
    </Box>
  )
})
