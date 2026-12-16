import { Waves } from 'lucide-react'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import type { MatchSignal } from '../../queries/search'

interface MatchNoteProps {
  match: MatchSignal
  /** `glyph` for dense rows, `full` where there is room to say it. */
  variant?: 'glyph' | 'full'
}

const EXPLANATION =
  'Matched on meaning — this result shares none of your words, but ' +
  'the index reads it as being about the same thing.'

/**
 * Only ever rendered for a purely semantic hit.
 *
 * A lexical hit already explains itself: the words you typed are
 * emphasised in the snippet. A semantic hit contains none of them,
 * and without a marker the reader's first conclusion is that search
 * is broken. Marking the exception rather than labelling every row is
 * what keeps the list quiet.
 */
export function MatchNote({ match, variant = 'glyph' }: MatchNoteProps) {
  if (match !== 'semantic') return null

  if (variant === 'glyph') {
    return (
      <Tooltip label={EXPLANATION} placement="top" openDelay={250} maxW="260px">
        <Flex align="center" color="ink.faint" flexShrink={0} aria-label={EXPLANATION}>
          <Waves size={13} strokeWidth={1.9} aria-hidden />
        </Flex>
      </Tooltip>
    )
  }

  return (
    <Flex align="center" gap="xs" color="ink.faint" flexShrink={0}>
      <Waves size={12} strokeWidth={1.9} aria-hidden />
      <Text fontFamily="mono" fontSize="10.5px" letterSpacing="wide" color="ink.faint">
        matched on meaning
      </Text>
    </Flex>
  )
}
