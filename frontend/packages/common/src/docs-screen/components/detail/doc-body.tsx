import { Box } from '@chakra-ui/react'
import { Markdown, Text } from '@blacksmith/ui-kit'
import { stripRepeatedTitle } from '../../utils'

interface DocBodyProps {
  body: string
  /** The title the page already shows. A body that opens by repeating
   *  it says the same words twice, so the opening heading goes. */
  title?: string
}

/**
 * The document itself, set to be read rather than skimmed.
 *
 * The sizes are the point. A heading that is a shade bolder than the
 * paragraph under it is not a heading, and these documents are long
 * enough that a reader needs to find their place in one after looking
 * away. So the levels separate: the section headings carry real size,
 * and the space above a heading is much larger than the space below
 * it, which is what attaches it to the text it introduces rather than
 * leaving it floating between two blocks.
 */
export function DocBody({ body, title }: DocBodyProps) {
  const content = title ? stripRepeatedTitle(body, title) : body
  const trimmed = content.trim()

  if (!trimmed) {
    return (
      <Text as="span" color="ink.faint" fontSize="14px">
        No content yet.
      </Text>
    )
  }

  return (
    <Box
      sx={{
        fontSize: '16px',
        lineHeight: '1.75',
        color: 'var(--chakra-colors-ink)',
        '& > *:first-of-type': { mt: 0 },
        '& > *:last-of-type': { mb: 0 },
        '& p + p': { mt: 'md' },

        // Well above, close below. A heading belongs to what follows
        // it, and equal space on both sides makes it belong to
        // neither.
        '& h1, & h2, & h3': {
          mt: 'xxl',
          mb: 'sm',
          letterSpacing: '-0.015em',
          lineHeight: '1.3',
        },
        '& h1': { fontSize: '22px' },
        '& h2': { fontSize: '19px' },
        '& h3': { fontSize: '16.5px' },

        '& ul, & ol': { pl: 'xl', mt: 'md', mb: 'md' },
        '& li + li': { mt: 'sm' },
        '& li': { pl: 'xs' },

        // A quotation in these documents is usually the sentence the
        // rest of the section exists to explain.
        '& blockquote': {
          borderLeft: '2px solid',
          borderColor: 'accent.line',
          pl: 'lg',
          my: 'lg',
          color: 'ink.muted',
        },

        '& table': { my: 'lg' },
        '& hr': { my: 'xxl', borderColor: 'border.subtle' },
      }}
    >
      <Markdown>{content}</Markdown>
    </Box>
  )
}
