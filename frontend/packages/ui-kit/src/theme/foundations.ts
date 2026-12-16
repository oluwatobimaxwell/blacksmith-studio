export const fonts = {
  heading: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`,
  body: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`,
  mono: `'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace`,
}

/**
 * `screen` is one viewport height that accounts for mobile browser
 * chrome — `100dvh` where supported, `100vh` where not. The fallback
 * pair lives on `--app-dvh` in `styles.global`, because a style prop
 * can only carry one declaration per property.
 *
 * Use it anywhere `100vh` used to appear: `h="screen"`, `minH="screen"`,
 * `maxH="screen"`. Inside a `calc()` reach for the variable itself —
 * `maxH="calc(var(--app-dvh) - 320px)"` — since token names do not
 * resolve within `calc`.
 */
export const sizes = {
  screen: 'var(--app-dvh)',
}

export const radii = {
  none: '0',
  xs: '4px',
  sm: '6px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  xxl: '20px',
  pill: '9999px',
}

export const shadows = {
  none: 'none',
  xs: '0 1px 2px rgba(0, 0, 0, 0.04)',
  sm: '0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)',
  md: '0 4px 12px rgba(0, 0, 0, 0.05), 0 1px 3px rgba(0, 0, 0, 0.04)',
  lg: '0 8px 24px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)',
  xl: '0 16px 48px -12px rgba(0, 0, 0, 0.12), 0 4px 12px rgba(0, 0, 0, 0.04)',
  edge: 'inset 0 1px 0 rgba(255, 255, 255, 0.5)',
  // A bar pinned to the bottom of a scrolling pane, lifted off what scrolls under it.
  pinnedBar: '0 -8px 24px -16px rgba(0, 0, 0, 0.08)',
  focus: '0 0 0 3px rgba(110, 110, 110, 0.35)',
  // Selection / current-state rings — use on cards, options, indicators.
  // `ring` is the default tap-target highlight; `ringStrong` is a step up
  // for current-marker / dialing affordances.
  ring: '0 0 0 3px rgba(0, 0, 0, 0.08)',
  ringStrong: '0 0 0 4px rgba(0, 0, 0, 0.10)',
  // Halo used for the call-stage dialing state — a soft accent ring with
  // an outer ink wash. Pair with `boxShadow={`${shadows.haloDialing}`}`.
  haloDialing: '0 0 0 8px var(--chakra-colors-accent-soft), 0 0 0 18px rgba(0, 0, 0, 0.04)',
}

export const lineHeights = {
  none: '1',
  tight: '1.1',
  snug: '1.25',
  normal: '1.5',
  relaxed: '1.65',
  loose: '1.7',
}

export const letterSpacings = {
  tighter: '-0.04em',
  tight: '-0.025em',
  snug: '-0.018em',
  normal: '-0.005em',
  none: '0',
  wide: '0.04em',
  wider: '0.06em',
  widest: '0.1em',
}
