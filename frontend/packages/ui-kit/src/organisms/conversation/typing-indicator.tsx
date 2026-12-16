import { Box, HStack } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { isForgeBased } from '../../theme/theme-name'

const bounce = keyframes`
  0%, 60%, 100% { transform: translateY(0); opacity: 0.45; }
  30%          { transform: translateY(-4px); opacity: 1; }
`

/** Same beat, a shorter hop — a 4px lift on a 3px dot reads as a
 *  jitter rather than a bounce. */
const nudge = keyframes`
  0%, 60%, 100% { transform: translateY(0); opacity: 0.3; }
  30%          { transform: translateY(-1.5px); opacity: 1; }
`

/** The site's `.typing-dots`: a quicker 3px lift in the faint ink. */
const siteHop = keyframes`
  0%, 100% { transform: none; opacity: 0.3; }
  50%      { transform: translateY(-3px); opacity: 1; }
`

const MD_DOTS = isForgeBased
  ? { bg: 'ink.faint', delays: [0, 0.15, 0.3], beat: (d: number) => `${siteHop} 1s ${d}s infinite ease-in-out` }
  : { bg: 'accent', delays: [0, 0.18, 0.36], beat: (d: number) => `${bounce} 1.4s ${d}s infinite ease-in-out` }

export interface TypingIndicatorProps {
  /**
   * - `md` (default) — a line of its own, inside a bubble or beside a
   *   name, where the dots are the whole message.
   * - `sm` — trailing a line of text, where they are a suffix on a
   *   sentence and must not outweigh it.
   */
  size?: 'sm' | 'md'
}

/**
 * Three dots that bounce in sequence, for whenever a teammate is
 * mid-thought and the surface would otherwise look stalled.
 *
 * `sm` inherits `currentColor` rather than taking the accent: it sits
 * inside a sentence, and a coloured suffix on a title reads as a badge
 * someone forgot to finish. `md` keeps the accent, because there it is
 * the only thing on the line.
 */
export function TypingIndicator({ size = 'md' }: TypingIndicatorProps) {
  const isSmall = size === 'sm'
  const dim = isSmall ? '3px' : '6px'

  return (
    <HStack
      gap={isSmall ? '2px' : '4px'}
      align="center"
      h={isSmall ? 'auto' : '18px'}
      display={isSmall ? 'inline-flex' : 'flex'}
      verticalAlign={isSmall ? 'middle' : undefined}
      aria-label="typing"
    >
      {(isSmall ? [0, 0.18, 0.36] : MD_DOTS.delays).map((delay, i) => (
        <Box
          key={i}
          w={dim}
          h={dim}
          borderRadius="full"
          bg={isSmall ? 'currentColor' : MD_DOTS.bg}
          opacity={0.5}
          animation={isSmall ? `${nudge} 1.4s ${delay}s infinite ease-in-out` : MD_DOTS.beat(delay)}
          // The dots are decoration on a line that already says what is
          // happening, so standing still is a complete state.
          sx={{
            '@media (prefers-reduced-motion: reduce)': {
              animation: 'none',
            },
          }}
        />
      ))}
    </HStack>
  )
}
