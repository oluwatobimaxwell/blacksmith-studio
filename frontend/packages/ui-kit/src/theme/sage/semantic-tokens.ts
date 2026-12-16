import { semanticTokens as forge } from '../forge/semantic-tokens'
import { surfaceWash } from './wash'

const floatShadow = {
  default: '0 2px 6px rgba(17, 24, 39, 0.06), 0 16px 40px -8px rgba(17, 24, 39, 0.2)',
  _dark: '0 2px 6px rgba(0, 0, 0, 0.5), 0 16px 48px -8px rgba(0, 0, 0, 0.9)',
}

/**
 * Forge's tokens over the sage palette. Sage restyles through tokens
 * alone: cards, bubbles and the workstrip lift on soft shadows with no
 * outline, overlays (menus, popovers, dialogs) float on a deeper one,
 * and the brand stays forge's green.
 */
export const semanticTokens = {
  ...forge,
  colors: {
    ...forge.colors,
    artemis: '#111214',
    // A background image, not a colour. It rides the colour tokens
    // because they are emitted verbatim per mode; global styles would
    // split the gradient at its commas.
    'surface.wash': surfaceWash,
    'surface.strip': { default: 'day.paper', _dark: 'night.paper' },
    'surface.panel': { default: 'day.raised', _dark: 'night.subtle' },
  },
  shadows: {
    ...forge.shadows,
    card: {
      default: '0 1px 2px rgba(17, 24, 39, 0.04), 0 12px 32px -12px rgba(17, 24, 39, 0.14)',
      _dark: '0 1px 2px rgba(0, 0, 0, 0.5), 0 12px 32px -12px rgba(0, 0, 0, 0.8)',
    },
    'card.hover': {
      default: '0 1px 2px rgba(17, 24, 39, 0.05), 0 16px 40px -12px rgba(17, 24, 39, 0.2)',
      _dark: '0 1px 2px rgba(0, 0, 0, 0.5), 0 16px 40px -12px rgba(0, 0, 0, 0.9)',
    },
    bubble: {
      default: '0 1px 2px rgba(17, 24, 39, 0.05), 0 2px 8px -2px rgba(17, 24, 39, 0.08)',
      _dark: '0 1px 2px rgba(0, 0, 0, 0.5), 0 2px 8px -2px rgba(0, 0, 0, 0.6)',
    },
    xl: floatShadow,
    float: floatShadow,
  },
}
