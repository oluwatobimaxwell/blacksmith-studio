import { liftedShadow, onCard, ring } from './components/shared'

/**
 * Settings, billing and plans in the site's language. Classic has none
 * of these names, so `useLayerStyle` hands it an empty object and the
 * classic look stands.
 */
export const settingsLayerStyles = {
  /** The frosted sticky save bar, on a hairline rather than a shadow. */
  saveBar: {
    bg: 'color-mix(in srgb, var(--chakra-colors-surface-canvas) 80%, transparent)',
    backdropFilter: 'blur(20px) saturate(1.4)',
    borderColor: 'border.subtle',
    boxShadow: 'none',
  },
  /** One row of a settings section: the site's `.checks` hairline rows. */
  settingsRow: {
    '& + &': {
      borderTopWidth: '1px',
      borderTopStyle: 'solid',
      borderColor: 'border.subtle',
    },
  },
  /** A record row in the site's `.crow` people cell: a 28px face. */
  recordRow: {
    '& .chakra-avatar': {
      '--avatar-size': '28px',
      '--avatar-font-size': '10px',
    },
  },
  /** The site's `.plan`: 22px corners on paper, on the card shadow. */
  planCard: {
    borderRadius: '22px',
    bg: 'surface.paper',
    borderWidth: 0,
    boxShadow: 'card',
    _hover: { boxShadow: 'card.hover' },
  },
  /** `.plan.hl`: the plan worth reaching for, on a 1.5px ink line. */
  planCardHighlight: {
    boxShadow: onCard(ring('ink', '1.5px')),
    _hover: { boxShadow: onCard(ring('ink', '1.5px')) },
  },
  planCardCurrent: {
    boxShadow: onCard(ring('ink-faint')),
    _hover: { boxShadow: onCard(ring('ink-faint')) },
  },
  /** `.seg2`: a pill well on the subtle background with a hairline. */
  pillWell: {
    bg: 'surface.subtle',
    borderWidth: 0,
    boxShadow: ring('border-subtle'),
  },
  pillWellItem: {
    fontSize: '13.5px',
    px: '16px',
    color: 'ink.muted',
    borderWidth: 0,
    boxShadow: 'none',
  },
  pillWellItemActive: {
    fontSize: '13.5px',
    px: '16px',
    bg: 'surface.paper',
    color: 'ink',
    borderWidth: 0,
    boxShadow: liftedShadow,
  },
}

export const settingsTextStyles = {
  /** `.plan .amt`: a big price in the body face, tracked tight. */
  priceAmount: {
    fontFamily: 'body',
    fontSize: '44px',
    letterSpacing: '-0.04em',
  },
  /** `.stat b`: a headline count in the body face, tracked tighter
   *  than a price because it stands alone. */
  summaryFigure: {
    fontFamily: 'body',
    letterSpacing: '-0.055em',
  },
}
