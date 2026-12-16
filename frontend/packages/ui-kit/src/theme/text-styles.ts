/** Navigation labels as text styles; `forge/text-styles.ts` carries
 *  the same names. These are classic's values exactly. */
export const textStyles = {
  navSection: {
    fontSize: '9.5px',
    color: 'ink.muted',
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    fontWeight: 'semibold',
  },
  navBrandName: { fontSize: '14px', fontWeight: 600, lineHeight: '1.2' },
  navBrandMeta: { fontSize: '10px', color: 'ink.muted' },
  /** Classic shows a review note's inline code as the raw backticks it
   *  always did; forge draws a chip (`forge/work-text-styles.ts`). */
  inlineCode: {
    '&::before': { content: '"`"' },
    '&::after': { content: '"`"' },
  },
}
