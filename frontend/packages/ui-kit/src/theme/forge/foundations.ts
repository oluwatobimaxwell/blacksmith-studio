import { lineHeights as classicLineHeights } from '../foundations'

export { fonts, letterSpacings, sizes } from '../foundations'

export const radii = {
  none: '0',
  xs: '4px',
  sm: '8px',
  md: '10px',
  lg: '14px',
  xl: '16px',
  xxl: '24px',
  pill: '9999px',
}

/** Every named shadow is mode-aware, so it lives in the semantic tokens. */
export const shadows = {
  none: 'none',
}

export const lineHeights = {
  ...classicLineHeights,
  body: '1.6',
}

/**
 * Motion. State changes run 150–250ms, entrances 600ms, all on one
 * ease-out curve. Use as `transitionDuration="base"` and
 * `transitionTimingFunction="standard"`.
 */
export const transition = {
  easing: {
    standard: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
  },
  duration: {
    fast: '150ms',
    base: '200ms',
    slow: '250ms',
    entrance: '600ms',
  },
}
