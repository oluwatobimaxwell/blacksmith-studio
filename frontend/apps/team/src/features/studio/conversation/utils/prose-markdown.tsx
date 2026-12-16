import type { MarkdownProps } from '@blacksmith/ui-kit'
import { ProseLink } from '../components/prose-link'

/** How what the agent said is drawn: its links through ProseLink. */
export const PROSE_COMPONENTS: MarkdownProps['components'] = {
  a: ({ href, children }) => <ProseLink href={href}>{children}</ProseLink>,
}

/** What the agent said, set to be read: the body a step softer than what it stresses, air between paragraphs and
 *  points, and small headings. */
export const PROSE_SX = {
  color: 'ink.subtle',
  '& p': { mb: 'md' },
  '& > :last-child': { mb: 0 },
  '& strong': { fontWeight: 600, color: 'ink' },
  '& h1, & h2, & h3, & h4': {
    fontSize: '14.5px',
    fontWeight: 600,
    letterSpacing: '-0.01em',
    color: 'ink',
    mt: 'lg',
    mb: 'xs',
  },
  '& > h1:first-of-type, & > h2:first-of-type, & > h3:first-of-type': { mt: 0 },
  '& ul, & ol': { my: 'sm', pl: '20px' },
  '& li': { pl: '4px', mb: 'xs' },
  '& li > p': { mb: 'xs' },
  '& blockquote': { my: 'md', pl: 'md', borderLeftWidth: '2px', borderColor: 'border', color: 'ink.muted' },
  '& hr': { my: 'lg', borderColor: 'border.subtle' },
}
