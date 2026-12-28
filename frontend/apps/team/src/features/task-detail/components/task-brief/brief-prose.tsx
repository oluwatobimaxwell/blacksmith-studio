import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import { Markdown } from '@blacksmith/ui-kit'

interface BriefProseProps {
  body: string
  /** The one section that gets read at lede size — see `TaskBrief`. */
  isLede?: boolean
}

/** The writing of a section of the brief, under the heading its fold gives it.
 *  Memoised because every instance builds a markdown processor, and the
 *  parsed sections it renders keep a stable identity across renders. */
export const BriefProse = memo(function BriefProse({ body, isLede }: BriefProseProps) {
  return (
    <Box as="section">
      <Box
        // Capped independently of the page rail: the cards around it
        // want the full width, a paragraph does not. Past roughly
        // eighty characters the eye loses the start of the next line.
        maxW="72ch"
        sx={{
          fontSize: isLede ? '16px' : '15px',
          lineHeight: '1.7',
          color: isLede ? 'var(--chakra-colors-ink)' : 'var(--chakra-colors-ink-subtle)',
          '& > *:first-of-type': { mt: 0 },
          '& > *:last-of-type': { mb: 0 },
          '& p + p': { mt: 'md' },
        }}
      >
        <Markdown>{body}</Markdown>
      </Box>
    </Box>
  )
})
