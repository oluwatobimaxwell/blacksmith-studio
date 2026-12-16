import { workLayerStyles } from './work-layer-styles'
import { memberLayerStyles } from './member-surfaces'
import { settingsLayerStyles } from './settings-styles'

const frosted = (surface: string) => ({
  bg: `color-mix(in srgb, var(--chakra-colors-${surface}) 80%, transparent)`,
  backdropFilter: 'blur(20px) saturate(1.4)',
})

/** The outer rail is dark in both modes: its styles name `night.*`.
 *  A workspace tile: an 8px square on the rail with a hairline. */
const railTile = {
  bg: 'night.paper',
  color: 'night.inkMuted',
  borderRadius: 'sm',
  boxShadow: 'inset 0 0 0 1px var(--chakra-colors-night-line)',
  _hover: { bg: 'night.raised', color: 'night.ink' },
}

/**
 * `toast`: the site's frosted toast, read by `useToast`. Classic has
 * no such layer style, so its toasts keep the plain alert.
 *
 * The rest carry classic's names (`../layer-styles.ts`) with the site's
 * in-app chrome: the `.side` rail, its `.nv` items, the `.proj` mark and
 * the frosted top bar.
 */
export const layerStyles = {
  toast: {
    ...frosted('surface-paper'),
    borderRadius: 'xl',
    border: 'none',
    boxShadow: 'float',
    '& .chakra-alert__title': { color: 'ink', fontWeight: 500 },
    '& .chakra-alert__desc': { color: 'ink.muted', opacity: 1 },
  },

  railFrame: {
    bg: 'surface.rail',
    boxShadow: 'inset -1px 0 0 var(--chakra-colors-night-line)',
  },
  railDivider: { borderColor: 'night.line' },
  railButton: {
    color: 'night.inkFaint',
    bg: 'transparent',
    _hover: { bg: 'whiteAlpha.50', color: 'night.ink' },
  },
  railTile: {
    ...railTile,
    _hover: { ...railTile._hover, transform: 'translateY(-1px)' },
  },
  railTileActive: {
    bg: 'night.raised',
    color: 'night.ink',
    borderRadius: 'sm',
    boxShadow: 'inset 0 0 0 1.5px var(--chakra-colors-night-ink)',
    _hover: { transform: 'translateY(-1px)' },
  },
  railOverflow: railTile,
  railBar: {
    left: '-12px',
    top: '10px',
    bottom: '10px',
    w: '2px',
    borderRadius: '2px',
    bg: 'night.ink',
  },
  railAvatar: { bg: 'night.ink', color: 'night.canvas' },
  navAvatar: { bg: 'brand.soft', color: 'brand.text' },
  initialsMark: {
    borderRadius: 'sm',
    bg: 'brand.soft',
    color: 'brand.text',
    fontFamily: 'body',
    fontWeight: 600,
  },
  menuPanel: {
    bg: 'surface.paper',
    border: 'none',
    borderRadius: '18px',
    boxShadow: 'float',
    _focus: { boxShadow: 'float', outline: 'none' },
  },
  menuRow: {
    mx: '6px',
    borderRadius: '12px',
    bg: 'transparent',
    _hover: { bg: 'surface.subtle' },
    '&[data-highlighted]': { bg: 'surface.subtle' },
  },
  topBar: frosted('surface-canvas'),
  stickyBar: { ...frosted('surface-canvas'), boxShadow: 'none' },
  ...settingsLayerStyles,
  ...memberLayerStyles,
  ...workLayerStyles,
}
