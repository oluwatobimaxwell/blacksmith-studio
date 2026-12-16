import { HINT_PLACEHOLDER } from '@blacksmith/ui-kit'

/** How a line written onto the page is set, by where it sits. */
export const DOCUMENT_INPUT_SIZES = {
  /** The document's own title. Its empty state is plain faint text: at that size, italic reads as a flourish. */
  title: {
    fontSize: { base: '30px', md: '40px' },
    fontWeight: 700,
    letterSpacing: '-0.025em',
    lineHeight: '1.15',
    _placeholder: { color: 'ink.faint' },
  },
  /** The first line of a block, such as a task's title. */
  line: {
    fontSize: '15px',
    fontWeight: 600,
    letterSpacing: '-0.005em',
    lineHeight: '1.4',
    _placeholder: HINT_PLACEHOLDER,
  },
} as const

export type DocumentInputSize = keyof typeof DOCUMENT_INPUT_SIZES
