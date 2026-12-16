/**
 * Forge type for the work surfaces (see `work-layer-styles.ts`). Classic
 * has none of these names, so its text keeps its own props.
 */
export const workTextStyles = {
  /** Mono task codes in `ink.faint`; your own a step brighter. */
  taskCode: {
    color: 'ink.faint',
    fontWeight: 400,
    letterSpacing: '0.04em',
    '&[data-yours]': { color: 'ink.muted', fontWeight: 500 },
  },
  boardLaneLabel: { fontWeight: 500 },
  /** Page and figure weights: 500 with tight tracking. */
  sprintTitle: { fontWeight: 500, letterSpacing: '-0.02em' },
  sprintFigure: { fontWeight: 500 },
  taskTitle: {
    fontSize: { base: '28px', md: '32px' },
    fontWeight: 500,
    letterSpacing: '-0.02em',
    lineHeight: '1.2',
    textWrap: 'balance',
  },
  /** The site's `.st b`. */
  stepLabel: {
    fontSize: '10px',
    fontWeight: 400,
    letterSpacing: '0.1em',
    color: 'ink.faint',
    '&[data-current]': { color: 'ink' },
  },
  coachTitle: { fontWeight: 500 },
  bylineName: { fontWeight: 500 },
  criterionIndex: { fontSize: '11px' },
  /** The site's `.msg .nm`: muted line, the name in ink at 500. */
  messageMeta: {
    '& [data-name]': { fontSize: '12.5px', fontWeight: 500, color: 'ink' },
  },
  /** The site's `.note b`. */
  noteSummary: { fontWeight: 500 },
  /** The site's `.note code`. */
  inlineCode: {
    fontFamily: 'mono',
    fontSize: '12px',
    bg: 'surface.raised',
    color: 'ink',
    px: '5px',
    py: '1px',
    borderRadius: '4px',
  },
}
