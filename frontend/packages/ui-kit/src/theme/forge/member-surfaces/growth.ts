const track = (h: string) => ({ gap: '4px', h, alignItems: 'stretch' })

const segment = (bg: string) => ({ h: 'auto', bg, borderRadius: '2px' })

/**
 * The site's `.lvbox`, `.seg` and `.obs`: the level read as a
 * segmented bar, the quote on an ink rule and the points as a mono
 * success pill.
 */
export const growthLayerStyles = {
  segmentTrack: track('3px'),
  segmentTrackThin: track('2px'),
  segment: segment('border'),
  segmentOn: segment('ink'),
  observationQuote: {
    borderLeft: '2px solid',
    borderColor: 'ink',
    pl: '12px',
  },
  pointsChip: {
    fontFamily: 'mono',
    fontSize: '13px',
    fontWeight: 400,
    letterSpacing: 'normal',
    lineHeight: 'normal',
    color: 'success',
    bg: 'success.soft',
    border: '1px solid',
    borderColor: 'success.line',
    borderRadius: 'pill',
    px: '10px',
    py: '5px',
  },
  hairlineRows: {
    gap: 0,
    '& > *': { py: '10px' },
    '& > * + *': {
      borderTop: '1px solid',
      borderColor: 'border.subtle',
    },
  },
}

export const growthTextStyles = {
  levelFigure: {
    fontFamily: 'body',
    fontSize: { base: '40px', md: '48px' },
    fontWeight: 500,
    letterSpacing: '-0.04em',
    lineHeight: '1',
  },
  levelName: { fontSize: '15px', fontWeight: 500 },
  statFigure: {
    fontFamily: 'body',
    fontSize: '26px',
    fontWeight: 500,
    letterSpacing: '-0.03em',
    lineHeight: '1',
  },
  signalFigure: {
    fontFamily: 'body',
    fontWeight: 500,
    letterSpacing: '-0.03em',
  },
  monoDate: {
    fontFamily: 'mono',
    fontSize: '11.5px',
    fontWeight: 400,
    color: 'ink.faint',
    letterSpacing: 'normal',
  },
}
