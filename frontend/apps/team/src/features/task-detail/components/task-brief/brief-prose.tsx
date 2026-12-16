import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import { Markdown, Text } from '@blacksmith/ui-kit'

interface BriefProseProps {
  /** Small-caps label above the prose. Omitted for an unstructured
   *  description, which has no section to name. */
  label?: string
  body: string
  /** The one section that gets read at lede size — see `TaskBrief`. */
  isLede?: boolean
}

/** A prose section of the brief: a quiet label, then the writing.
 *  Memoised because every instance builds a markdown processor, and the
 *  parsed sections it renders keep a stable identity across renders. */
export const BriefProse = memo(function BriefProse({ label, body, isLede }: BriefProseProps) {
  return (
    <Box as="section">
      {label && (
        <Text as="h2" variant="eyebrow" mb="sm">
          {label}
        </Text>
      )}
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
