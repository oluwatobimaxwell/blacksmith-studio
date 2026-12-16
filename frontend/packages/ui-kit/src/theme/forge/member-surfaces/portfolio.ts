import { growthLayerStyles } from './growth'

const portfolioSegment = { w: 'auto', flex: 1, border: 'none' }

/** The site's marketing `.card`, its `.comp` grid and `.quote`. */
export const portfolioLayerStyles = {
  portfolioCard: {
    border: 'none',
    borderRadius: 'xxl',
    bg: 'surface.paper',
    boxShadow: 'float',
  },
  portfolioQuote: {
    p: '16px',
    borderRadius: '12px',
    bg: 'surface.raised',
  },
  portfolioCompetencyGrid: {
    display: 'grid',
    gridTemplateColumns: { base: '1fr', md: '1fr 1fr' },
    columnGap: '28px',
    rowGap: '12px',
    pt: '22px',
    borderTop: '1px solid',
    borderColor: 'border.subtle',
    '& > * > [aria-hidden]': { display: 'none' },
  },
  portfolioSegmentTrack: { ...growthLayerStyles.segmentTrackThin, w: '96px' },
  portfolioSegment: { ...growthLayerStyles.segment, ...portfolioSegment },
  portfolioSegmentOn: { ...growthLayerStyles.segmentOn, ...portfolioSegment },
}

export const portfolioTextStyles = {
  cardFoot: {
    fontFamily: 'mono',
    fontSize: '11.5px',
    fontWeight: 400,
    letterSpacing: 'normal',
    textTransform: 'none',
    color: 'ink.faint',
  },
}
