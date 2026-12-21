import { layerStyles as forge } from '../forge'
import { quietTone } from '../utils/quiet-tone'

const blockedEdge = 'inset 3px 0 0 var(--chakra-colors-danger)'
const liftable = ':not([data-overlay]):not([data-dragging]):hover'

/** Forge's looks, with the board on the page in Studio: a lane is a heading over its cards with no box round it, a
 *  card is flat and lifts a shade on hover, and a card's markers are coloured words in the body's type. */
export const layerStyles = {
  ...forge,
  boardLane: {
    bg: 'transparent',
    borderColor: 'transparent',
    borderRadius: 'md',
    px: 0,
    '&[data-over]': { bg: 'surface.subtle', borderColor: 'transparent' },
  },
  boardLaneEmpty: {
    borderColor: 'transparent',
    justifyContent: 'flex-start',
    minH: 0,
    py: 'sm',
    '& .chakra-text': { textAlign: 'left', fontSize: '13px' },
  },
  boardLaneCount: { bg: 'transparent', borderColor: 'transparent', px: 0, minW: 0 },
  boardCard: {
    bg: 'surface.subtle',
    border: 'none',
    borderRadius: 'md',
    boxShadow: 'none',
    '&[data-blocked]': { boxShadow: blockedEdge },
    '&[data-overlay]': { boxShadow: 'float' },
    [`&${liftable}`]: { bg: 'surface.raised', boxShadow: 'none', transform: 'none' },
    [`&[data-blocked]${liftable}`]: { boxShadow: blockedEdge },
  },
  boardChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    whiteSpace: 'nowrap',
    fontFamily: 'body',
    fontSize: '12px',
    letterSpacing: 'normal',
    textTransform: 'none',
    border: 'none',
    p: 0,
    ...quietTone('ink.muted'),
    '& .chakra-text': { color: 'inherit', fontSize: 'inherit', fontWeight: 'inherit', letterSpacing: 'inherit' },
    '& svg': { width: '12px', height: '12px' },
    '&[data-tone="success"]': quietTone('success'),
    '&[data-tone="warning"]': quietTone('warning'),
    '&[data-tone="danger"]': quietTone('danger'),
    '&[data-tone="accent"]': quietTone('brand.text'),
  },
}
