import { Box } from '@chakra-ui/react'
import { wordInk } from './board-colours'
import type { MarkedRun } from './inline-marks'
import { safeLink } from './safe-link'
import { BOLD_WEIGHT, CODE_STYLE, LINK_INK } from './word-styles'

/** One run of words drawn with its marks: bold, italic, underlined, struck, code, in a colour, or a link. */
export function RichRun({ run }: { run: MarkedRun }) {
  const lines = [run.underline || run.link ? 'underline' : '', run.strike ? 'line-through' : ''].filter(Boolean)
  const href = safeLink(run.link)
  return (
    <Box
      as={run.code ? 'code' : href ? 'a' : 'span'}
      {...(href && { href, target: '_blank', rel: 'noopener noreferrer' })}
      fontWeight={run.bold ? BOLD_WEIGHT : undefined}
      fontStyle={run.italic ? 'italic' : undefined}
      textDecoration={lines.length ? lines.join(' ') : undefined}
      color={run.color ? wordInk(run.color) : run.link ? LINK_INK : undefined}
      {...(run.code ? CODE_STYLE : {})}
    >
      {run.text}
    </Box>
  )
}
