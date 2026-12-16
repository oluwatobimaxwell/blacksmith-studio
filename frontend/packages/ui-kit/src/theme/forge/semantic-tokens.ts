/**
 * Forge semantic tokens. Same names as classic so components pick the
 * theme up through tokens; values follow `docs/forge-theme.md`.
 *
 * `accent` keeps its meaning (the primary ink). The green is `brand`,
 * set in touches: links, counts, initials, active indicators, progress,
 * the highlighted card and, in dark mode only, the primary action.
 */
export const semanticTokens = {
  colors: {
    artemis: '#0b0b0b',

    accent: { default: 'day.ink', _dark: 'night.ink' },
    'accent.contrast': { default: 'day.canvas', _dark: 'day.ink' },
    'accent.hover': { default: 'day.inkSubtle', _dark: 'night.inkSubtle' },
    'accent.soft': { default: 'day.subtle', _dark: 'night.raised' },
    'accent.line': { default: 'day.lineStrong', _dark: 'night.lineStrong' },
    'accent.text': { default: 'day.ink', _dark: 'night.ink' },

    brand: { default: 'mint.800', _dark: 'mint.400' },
    'brand.hover': { default: 'mint.900', _dark: 'mint.300' },
    'brand.contrast': { default: 'day.paper', _dark: 'mint.ink' },
    'brand.soft': { default: 'mint.50', _dark: 'mint.nightSoft' },
    'brand.line': { default: 'mint.100', _dark: 'mint.nightLine' },
    'brand.tint': { default: 'mint.tint', _dark: 'mint.nightTint' },
    'brand.text': { default: 'mint.900', _dark: 'mint.300' },
    // The primary action: ink on the light page, the green in dark.
    action: { default: 'day.ink', _dark: 'mint.400' },
    'action.contrast': { default: 'day.canvas', _dark: 'mint.ink' },
    focus: { default: 'mint.700', _dark: 'mint.400' },
    'glow.brand': {
      default: 'rgba(70, 200, 130, 0.26)',
      _dark: 'rgba(110, 231, 160, 0.22)',
    },
    'glow.teal': {
      default: 'rgba(70, 180, 210, 0.18)',
      _dark: 'rgba(80, 190, 220, 0.12)',
    },
    selection: {
      default: 'rgba(60, 190, 115, 0.24)',
      _dark: 'rgba(110, 231, 160, 0.28)',
    },
    // Charts: grey first, the brand green on the series that matters.
    'chart.series': { default: 'day.inkFaint', _dark: 'night.inkFaint' },
    'chart.key': { default: 'mint.600', _dark: 'mint.300' },
    // A heatmap's steps, none to most.
    'heat.0': { default: 'day.subtle', _dark: 'night.raised' },
    'heat.1': { default: 'mint.100', _dark: 'mint.nightSoft' },
    'heat.2': { default: 'mint.200', _dark: 'mint.nightMid' },
    'heat.3': { default: 'mint.500', _dark: 'mint.nightHigh' },
    'heat.4': { default: 'mint.800', _dark: 'mint.400' },

    ink: { default: 'day.ink', _dark: 'night.ink' },
    'ink.subtle': { default: 'day.inkSubtle', _dark: 'night.inkSubtle' },
    'ink.muted': { default: 'day.inkMuted', _dark: 'night.inkMuted' },
    'ink.faint': { default: 'day.inkFaint', _dark: 'night.inkFaint' },

    'surface.canvas': { default: 'day.canvas', _dark: 'night.canvas' },
    // A step deeper than the canvas: chrome beside the page that should recede, such as a studio's rail.
    'surface.sunken': { default: 'day.sunken', _dark: 'night.sunken' },
    'surface.subtle': { default: 'day.subtle', _dark: 'night.subtle' },
    'surface.paper': { default: 'day.paper', _dark: 'night.paper' },
    'surface.raised': { default: 'day.raised', _dark: 'night.raised' },
    // The side panel beside a page (details, notifications). Forge lays
    // it as paper; a theme can set it a step off both the page and the
    // cards so the cards inside it still show.
    'surface.panel': { default: 'day.paper', _dark: 'night.paper' },
    // The task's workstrip: forge sets it in the task body's own colour.
    'surface.strip': { default: 'day.canvas', _dark: 'night.canvas' },
    // The project sidebar follows the mode: warm grey in light, the
    // site's `#111111` side panel in dark. Only the outer 64px rail
    // stays dark in both.
    'surface.sidebar': { default: 'day.rail', _dark: 'night.rail' },
    // The rail and the spotlight panels stay dark in both modes, like the
    // site's in-app panels: their users paint light text on them.
    'surface.rail': { default: 'night.rail', _dark: 'night.rail' },
    'surface.spotlight': { default: 'night.paper', _dark: 'night.spotlight' },
    // Dark in both modes, for panels that leave the page's own mode.
    'surface.deep': { default: 'night.paper', _dark: 'night.canvas' },

    border: { default: 'day.lineStrong', _dark: 'night.lineStrong' },
    'border.subtle': { default: 'day.line', _dark: 'night.line' },

    'skeleton.start': { default: 'day.subtle', _dark: 'night.raised' },
    'skeleton.end': { default: 'day.line', _dark: 'night.line' },

    success: { default: 'ok.500', _dark: 'ok.400' },
    'success.soft': { default: 'ok.soft', _dark: 'ok.nightSoft' },
    'success.line': { default: 'ok.line', _dark: 'ok.nightLine' },
    warning: { default: 'warn.500', _dark: 'warn.400' },
    'warning.soft': { default: 'warn.soft', _dark: 'warn.nightSoft' },
    'warning.line': { default: 'warn.line', _dark: 'warn.nightLine' },
    danger: { default: 'danger.500', _dark: 'danger.400' },
    // Hexes rather than `danger.soft`/`danger.line`: those palette keys
    // share the token's own name and would resolve to themselves.
    'danger.soft': { default: '#fbece9', _dark: 'danger.nightSoft' },
    'danger.line': { default: '#edbdb5', _dark: 'danger.nightLine' },

    // Chakra's own base tokens, so unstyled elements and default
    // borders land on forge values too.
    'chakra-body-text': { default: 'day.ink', _dark: 'night.ink' },
    'chakra-body-bg': { default: 'day.canvas', _dark: 'night.canvas' },
    'chakra-border-color': { default: 'day.line', _dark: 'night.line' },
    'chakra-inverse-text': { default: 'day.canvas', _dark: 'day.ink' },
    'chakra-subtle-bg': { default: 'day.subtle', _dark: 'night.subtle' },
    'chakra-subtle-text': { default: 'day.inkMuted', _dark: 'night.inkMuted' },
    'chakra-placeholder-color': { default: 'day.inkFaint', _dark: 'night.inkFaint' },
  },
  sizes: {
    // The site's `.proj .ic`: a 30px mark.
    'nav.mark': { default: '30px', _dark: '30px' },
  },
  shadows: {
    xs: {
      default: '0 1px 2px rgba(0, 0, 0, 0.04)',
      _dark: '0 1px 2px rgba(0, 0, 0, 0.5)',
    },
    sm: {
      default: '0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)',
      _dark: '0 1px 3px rgba(0, 0, 0, 0.5), 0 1px 2px rgba(0, 0, 0, 0.4)',
    },
    md: {
      default: '0 4px 12px rgba(0, 0, 0, 0.05), 0 1px 3px rgba(0, 0, 0, 0.04)',
      _dark: '0 4px 12px rgba(0, 0, 0, 0.5), 0 1px 3px rgba(0, 0, 0, 0.4)',
    },
    lg: {
      default: '0 8px 24px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)',
      _dark: '0 8px 24px rgba(0, 0, 0, 0.6), 0 1px 2px rgba(0, 0, 0, 0.4)',
    },
    // The old top step is the one overlays use, so it takes `float`.
    xl: {
      default: '0 50px 120px -50px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(0, 0, 0, 0.08)',
      _dark: '0 50px 120px -50px rgba(0, 0, 0, 0.95), 0 0 0 1px rgba(255, 255, 255, 0.07)',
    },
    float: {
      default: '0 50px 120px -50px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(0, 0, 0, 0.08)',
      _dark: '0 50px 120px -50px rgba(0, 0, 0, 0.95), 0 0 0 1px rgba(255, 255, 255, 0.07)',
    },
    hairline: {
      default: '0 0 0 1px var(--chakra-colors-border-subtle)',
      _dark: '0 0 0 1px var(--chakra-colors-border-subtle)',
    },
    // How every card sits on the page, at rest and under the pointer,
    // and how a message bubble sits in a thread. A theme restyles all
    // of them by changing these three.
    card: {
      default: '0 0 0 1px var(--chakra-colors-border-subtle)',
      _dark: '0 0 0 1px var(--chakra-colors-border-subtle)',
    },
    'card.hover': {
      default: '0 0 0 1px var(--chakra-colors-border)',
      _dark: '0 0 0 1px var(--chakra-colors-border)',
    },
    bubble: {
      default: '0 0 0 1px var(--chakra-colors-border-subtle)',
      _dark: '0 0 0 1px var(--chakra-colors-border-subtle)',
    },
    edge: {
      default: 'inset 0 1px 0 rgba(255, 255, 255, 0.5)',
      _dark: 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
    },
    // Draws the same ring as the global focus outline (2px, 3px off the
    // edge) for the components that set `outline: none` and focus with
    // a shadow. Where both apply they overlap exactly.
    focus: {
      default: '0 0 0 3px var(--chakra-colors-surface-canvas), 0 0 0 5px var(--chakra-colors-focus)',
      _dark: '0 0 0 3px var(--chakra-colors-surface-canvas), 0 0 0 5px var(--chakra-colors-focus)',
    },
    ring: {
      default: '0 0 0 3px rgba(0, 0, 0, 0.08)',
      _dark: '0 0 0 3px rgba(255, 255, 255, 0.1)',
    },
    ringStrong: {
      default: '0 0 0 4px rgba(0, 0, 0, 0.1)',
      _dark: '0 0 0 4px rgba(255, 255, 255, 0.14)',
    },
    haloDialing: {
      default: '0 0 0 8px var(--chakra-colors-accent-soft), 0 0 0 18px rgba(0, 0, 0, 0.04)',
      _dark: '0 0 0 8px var(--chakra-colors-accent-soft), 0 0 0 18px rgba(255, 255, 255, 0.04)',
    },
  },
}
