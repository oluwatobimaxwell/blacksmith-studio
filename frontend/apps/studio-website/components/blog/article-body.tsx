'use client'

import { Markdown } from '@ui-kit/molecules/markdown'

/** Reading type for an article: larger than the app's, with room between its parts. */
const ARTICLE_SX = {
  maxW: '680px',
  fontSize: { base: '16.5px', md: '17.5px' },
  color: 'ink.subtle',
  '& p': { lineHeight: '1.75' },
  '& p:not(:last-child)': { marginBottom: '1.15em' },
  '& h2': {
    mt: '2.2em',
    mb: '0.6em',
    fontSize: { base: '22px', md: '26px' },
    fontWeight: 500,
    letterSpacing: '-0.02em',
    color: 'ink',
  },
  '& h3': { mt: '1.8em', mb: '0.5em', fontSize: '20px', fontWeight: 500, color: 'ink' },
  '& ul, & ol': { pl: '1.3em', mb: '1.15em' },
  '& li': { lineHeight: '1.7', mb: '0.4em' },
  '& li::marker': { color: 'ink.faint' },
  '& strong': { fontWeight: 600, color: 'ink' },
  '& a': { color: 'ink', textDecoration: 'underline', textUnderlineOffset: '3px' },
  '& code:not(pre code)': {
    fontSize: '0.88em',
    px: '0.35em',
    py: '0.1em',
    borderRadius: 'sm',
    bg: 'surface.raised',
    color: 'ink',
  },
  // Fenced code renders as the kit's code viewer, a block of its own.
  '& > div': { my: '1.3em' },
  '& table': { w: 'full', my: '1.4em', fontSize: '15px', borderCollapse: 'collapse' },
  '& th, & td': { textAlign: 'left', py: '10px', pr: 'md', borderBottomWidth: '1px', borderColor: 'border.subtle' },
  '& th': { color: 'ink', fontWeight: 500 },
}

/** An article's Markdown, set for reading. */
export function ArticleBody({ markdown }: { markdown: string }) {
  return <Markdown sx={ARTICLE_SX}>{markdown}</Markdown>
}
