import { focusOutline, onCard, ring } from './components/shared'
import { statusIntents, statusPill } from './components/status-pill'

const blockedEdge = `inset 3px 0 0 var(--chakra-colors-danger), ${ring('danger-line')}`
const liftable = ':not([data-overlay]):not([data-dragging]):hover'

const diffRoot = (mode: 'dark' | 'light') => `&&& .diff-tailwindcss-wrapper[data-theme="${mode}"] .diff-style-root`

/** Same hues as the site's `.ln.a` / `.ln.d`; light tints stay faint. */
const diffTints = (add: string, del: string, addHi: string, delHi: string, gutter: string) => ({
  '--diff-add-content--': add,
  '--diff-add-lineNumber--': add,
  '--diff-add-content-highlight--': addHi,
  '--diff-del-content--': del,
  '--diff-del-lineNumber--': del,
  '--diff-del-content-highlight--': delHi,
  '--diff-plain-lineNumber-color--': gutter,
  '--diff-expand-lineNumber-color--': gutter,
})

/**
 * Forge looks for the work surfaces: the sprint board, the task page's
 * stepper and coach row, the review diff and the chat thread. Classic
 * has none of these names, so `useLayerStyle` hands it an empty object
 * and those surfaces keep their own props. States ride data attributes.
 */
export const workLayerStyles = {
  boardLane: {
    bg: 'surface.subtle',
    borderColor: 'border.subtle',
    borderRadius: 'xl',
    '&[data-over]': { bg: 'surface.raised', borderColor: 'border' },
  },
  boardLaneCount: {
    bg: 'surface.paper',
    borderColor: 'border.subtle',
    borderRadius: 'pill',
  },
  boardCard: {
    bg: 'surface.paper',
    border: 'none',
    borderRadius: 'lg',
    boxShadow: 'card',
    '&[data-yours]': { boxShadow: onCard(ring('ink-faint')) },
    '&[data-blocked]': { boxShadow: onCard(blockedEdge) },
    '&[data-overlay]': { boxShadow: 'float' },
    [`&${liftable}`]: { boxShadow: 'card.hover', transform: 'translateY(-1px)' },
    [`&[data-yours]${liftable}`]: { boxShadow: onCard(ring('ink-muted')) },
    [`&[data-blocked]${liftable}`]: { boxShadow: onCard(blockedEdge) },
  },
  boardCardFooter: { flexWrap: 'wrap', rowGap: '4px', flexShrink: 1, minW: 0 },
  /** The step 2 status pill around a card's footer marker. */
  boardChip: {
    ...statusPill,
    ...statusIntents.neutral,
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    whiteSpace: 'nowrap',
    '& .chakra-text': {
      color: 'inherit',
      fontSize: 'inherit',
      fontWeight: 'inherit',
      letterSpacing: 'inherit',
    },
    '& svg': { width: '10px', height: '10px' },
    '&[data-tone="success"]': statusIntents.success,
    '&[data-tone="warning"]': statusIntents.warning,
    '&[data-tone="danger"]': statusIntents.danger,
    '&[data-tone="accent"]': statusIntents.primary,
  },
  sprintCode: {
    bg: 'transparent',
    boxShadow: ring('border'),
    borderRadius: 'pill',
    color: 'ink.muted',
    fontWeight: 400,
    px: '8px',
    py: '2px',
  },

  /** The site's `.stepper` card. */
  workstripFrame: {
    // The task body's own background, so the strip reads as part of it.
    bg: 'surface.strip',
    border: '1px solid',
    borderColor: 'transparent',
    borderRadius: '12px',
    boxShadow: 'card',
  },
  /** The site's `.coach` band. */
  workstripCoach: {
    bg: 'brand.tint',
    borderColor: 'brand.line',
    borderBottomRadius: '12px',
    '&[data-our-fault]': { bg: 'warning.soft', borderColor: 'warning.line' },
  },
  /** The site's `.st .dot`: dashed ahead, green with a dark tick behind,
   *  an ink ring with an ink centre where the task stands. */
  stepDot: {
    boxSize: '18px',
    bg: 'surface.paper',
    boxShadow: 'none',
    border: '1.5px dashed',
    // The site's `#444`: between the line and the faint ink.
    borderColor: 'color-mix(in srgb, var(--chakra-colors-ink-faint) 55%, var(--chakra-colors-border))',
    color: 'ink.faint',
    '& > svg': { width: '11px', height: '11px', strokeWidth: 3 },
    '& [data-centre]': { boxSize: '7px' },
    '&[data-state="done"]': { border: 'none', bg: 'success', color: 'accent.contrast' },
    // The step you are on reads green, the colour the road walks in.
    '&[data-state="active"]': { border: '1.5px solid', borderColor: 'success', color: 'success' },
    '&[data-state="active"] [data-centre]': { bg: 'success' },
    '&[data-state="attention"]': { border: '1.5px solid', borderColor: 'currentColor' },
  },

  /** The site's `.review` frame and `.diff` body. */
  diffFile: { borderRadius: '12px' },
  diffFileHeader: {
    bg: 'surface.paper',
    py: '7px',
    _hover: { bg: 'surface.subtle' },
    '& .chakra-text': { fontSize: '11px' },
  },
  diffView: {
    '& .diff-style-root td': { lineHeight: '1.85' },
    '& [data-operator="-"]': { color: 'danger' },
    '& [data-operator="+"]': { color: 'success' },
    '& [data-operator="-"] ~ *': { textDecoration: 'line-through' },
    [diffRoot('dark')]: diffTints(
      'rgba(76, 195, 138, 0.10)',
      'rgba(240, 90, 70, 0.10)',
      'rgba(76, 195, 138, 0.24)',
      'rgba(240, 90, 70, 0.24)',
      '#555555',
    ),
    [diffRoot('light')]: diffTints(
      'rgba(76, 195, 138, 0.13)',
      'rgba(240, 90, 70, 0.09)',
      'rgba(76, 195, 138, 0.30)',
      'rgba(240, 90, 70, 0.22)',
      'var(--chakra-colors-ink-faint)',
    ),
  },
  /** The site's `.note`: a hairline above, no coloured bar. */
  diffNotes: {
    bg: 'surface.paper',
    borderLeftWidth: 0,
    borderTop: '1px solid',
    borderTopColor: 'border.subtle',
    px: '16px',
    py: '14px',
  },

  /** The site's `.msg .bub`. The reader's own sit flat on the raised
   *  surface, so the replies they are reading are the ones that lift. */
  messageBubble: {
    px: '16px',
    py: '12px',
    borderRadius: '14px',
    bg: 'surface.paper',
    boxShadow: 'bubble',
    lineHeight: '1.6',
    '&[data-own]': { bg: 'surface.raised', boxShadow: 'none' },
  },
  /** The composer takes the step 2 field look. */
  composerFrame: {
    bg: 'surface.paper',
    border: '1px solid',
    borderColor: 'transparent',
    borderRadius: 'lg',
    boxShadow: 'card',
    _hover: { boxShadow: 'card.hover' },
    _focusWithin: { ...focusOutline, boxShadow: 'card' },
    '&[data-dragging]': { borderColor: 'ink.muted' },
  },
}
