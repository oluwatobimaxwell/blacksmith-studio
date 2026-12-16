import { Markdown, type MarkdownProps } from './markdown'

/**
 * Document rhythm, over the kit's defaults.
 *
 * `Markdown` is tuned for chat, where messages are short and air
 * between blocks is wasted height. A document is the other thing: five
 * hundred words with a structure, read once, and at those defaults its
 * headings sat on top of the paragraph above and read as bold sentences
 * rather than as sections.
 *
 * Set as CSS rather than through the `components` map because all of it
 * is spacing and weight — not different elements — and a map would mean
 * re-declaring every renderer to change its margin.
 */
const DOCUMENT_PROSE = {
  // Whatever heads the document — a drawer's own header, a tab strip —
  // is the top of it; the first heading under that should not add a
  // second gap.
  '& > *:first-of-type': { mt: 0 },
  'h1, h2': {
    fontSize: '16.5px',
    fontWeight: 600,
    letterSpacing: '-0.015em',
    color: 'ink',
    mt: 'xxl',
    mb: 'sm',
  },
  h3: {
    fontSize: '14px',
    fontWeight: 600,
    letterSpacing: '0.02em',
    textTransform: 'uppercase',
    color: 'ink.muted',
    mt: 'xl',
    mb: 'sm',
  },
  h4: {
    fontSize: '14.5px',
    fontWeight: 600,
    color: 'ink',
    mt: 'lg',
    mb: 'xs',
  },
  p: { mb: 'md' },
  'ul, ol': { my: 'md', pl: '20px' },
  li: { mb: 'sm' },
  'li::marker': { color: 'ink.faint' },
  blockquote: {
    my: 'lg',
    py: 'xs',
    borderLeftWidth: '2px',
    borderColor: 'brand',
    color: 'ink',
    fontStyle: 'italic',
  },
  hr: { my: 'xl', borderColor: 'border.subtle' },
  strong: { fontWeight: 600, color: 'ink' },
}

/**
 * Markdown set as a document rather than as a message.
 *
 * For the long-form text the backend stores as markdown and people read
 * once: a challenge brief, consent wording, a policy. Every prop falls
 * through to `Markdown`, and an `sx` of your own merges over the rhythm
 * rather than replacing it — so a caller can set a smaller size for a
 * secondary document without re-declaring the spacing.
 */
export function Prose({ sx, ...rest }: MarkdownProps) {
  return <Markdown fontSize="15px" color="ink.subtle" lineHeight={1.75} {...rest} sx={{ ...DOCUMENT_PROSE, ...sx }} />
}
