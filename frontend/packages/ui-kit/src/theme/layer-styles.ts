/**
 * Navigation chrome as layer styles, so the forge theme can restyle it
 * without the components asking which theme is on. These are classic's
 * values exactly; `forge/layer-styles.ts` carries the same names.
 *
 * The `rail*` styles are the outer 64px workspace rail, dark in both
 * modes, so they name fixed palette values rather than mode tokens.
 */
export const layerStyles = {
  railFrame: { bg: 'surface.rail' },
  railDivider: { borderColor: 'whiteAlpha.100' },
  railButton: {
    color: 'slate.300',
    bg: 'transparent',
    _hover: { bg: 'whiteAlpha.100', color: 'white' },
  },
  railTile: {
    borderRadius: 'md',
    bg: 'slate.700',
    color: 'white',
    _hover: { bg: 'slate.600', transform: 'translateY(-1px)' },
  },
  railTileActive: {
    borderRadius: 'md',
    bg: 'white',
    color: 'black',
    _hover: { bg: 'white', transform: 'translateY(-1px)' },
  },
  /** The `+N` fold: a workspace tile holding a count, without the lift. */
  railOverflow: {
    borderRadius: 'md',
    bg: 'slate.700',
    color: 'white',
    _hover: { bg: 'slate.600' },
  },
  railBar: {
    left: '-12px',
    top: '6px',
    bottom: '6px',
    w: '3px',
    borderRightRadius: 'full',
    bg: 'white',
  },
  railAvatar: { bg: 'surface.deep', color: 'slate.100' },
  navAvatar: { bg: 'surface.deep', color: 'slate.100' },
  initialsMark: {
    borderRadius: 'md',
    bg: 'slate.900',
    color: 'white',
    fontFamily: 'heading',
    fontWeight: 'extrabold',
    _dark: { bg: 'white', color: 'slate.900' },
  },
  menuPanel: {
    bg: 'surface.paper',
    borderColor: 'border.subtle',
    borderRadius: 'md',
    boxShadow: 'lg',
    _focus: { boxShadow: 'lg', outline: 'none' },
  },
  menuRow: {
    bg: 'transparent',
    _hover: { bg: 'surface.canvas' },
    '&[data-highlighted]': { bg: 'surface.canvas' },
  },
  topBar: { bg: 'surface.canvas' },
  stickyBar: { bg: 'surface.paper', boxShadow: 'sm' },
}
