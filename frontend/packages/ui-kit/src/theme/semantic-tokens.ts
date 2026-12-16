export const semanticTokens = {
  colors: {
    // Brand primary — locked to near-black in BOTH modes. Use this for
    // surfaces that should always render the brand color regardless of
    // the user's color-mode (e.g. the auth-page brand panel).
    artemis: 'artemis.700',

    accent: { default: 'artemis.500', _dark: 'white' },
    'accent.hover': { default: 'artemis.600', _dark: 'artemis.200' },
    'accent.soft': { default: 'artemis.50', _dark: 'artemis.900' },
    'accent.line': { default: 'artemis.100', _dark: 'artemis.700' },
    'accent.text': { default: 'artemis.700', _dark: 'artemis.100' },

    // Forge's green touches fall back to the accent here.
    brand: { default: 'artemis.500', _dark: 'white' },
    'brand.hover': { default: 'artemis.600', _dark: 'artemis.200' },
    'brand.contrast': { default: 'white', _dark: 'artemis.900' },
    'brand.soft': { default: 'artemis.50', _dark: 'artemis.900' },
    'brand.tint': { default: 'artemis.50', _dark: 'artemis.900' },
    'brand.line': { default: 'artemis.100', _dark: 'artemis.700' },
    'brand.text': { default: 'artemis.700', _dark: 'artemis.100' },
    'heat.0': { default: 'slate.100', _dark: 'night.subtle' },
    'heat.1': { default: 'artemis.100', _dark: 'artemis.800' },
    'heat.2': { default: 'artemis.300', _dark: 'artemis.600' },
    'heat.3': { default: 'artemis.500', _dark: 'artemis.400' },
    'heat.4': { default: 'artemis.700', _dark: 'artemis.200' },

    ink: { default: 'slate.900', _dark: 'white' },
    'ink.subtle': { default: 'slate.700', _dark: 'slate.200' },
    'ink.muted': { default: 'slate.500', _dark: 'slate.400' },
    'ink.faint': { default: 'slate.400', _dark: 'slate.500' },

    'surface.canvas': { default: 'slate.50', _dark: 'night.canvas' },
    // A step deeper than the canvas in both modes: chrome beside the page that should recede, such as a studio's rail.
    'surface.sunken': { default: 'slate.100', _dark: 'night.sunken' },
    'surface.paper': { default: 'white', _dark: 'night.paper' },
    'surface.subtle': { default: 'slate.100', _dark: 'night.subtle' },
    // One step elevated above `surface.paper` in both modes — use for
    // tap-target tiles or chips that sit on top of a paper-surfaced
    // container and need to read as raised in dark mode (where paper
    // and subtle share a value).
    'surface.raised': { default: 'slate.100', _dark: 'night.raised' },
    // The project sidebar inside the workspace card: the canvas here.
    'surface.sidebar': { default: 'slate.50', _dark: 'night.canvas' },
    // Fixed rail surfaces — these never invert with color mode. The
    // app's nav rail is force-wrapped in `<DarkSurface>` so its
    // background stack always reads as dark, regardless of the user's
    // global light/dark setting. Both values explicitly repeat in
    // `_dark` so the resolution is unambiguous in either mode.
    'surface.rail': { default: 'slate.800', _dark: 'slate.800' },
    'surface.deep': { default: 'slate.900', _dark: 'night.canvas' },
    // Spotlight surface — always reads as a deep editorial block.
    // In light mode it's a hero-dark anchor against the light
    // canvas (slate.900); in dark mode it lifts slightly above the
    // canvas so it stays visible (#0d0d0d canvas → #1f1f1f
    // spotlight). Used by `Callout` and any future "always dark
    // hero" tile.
    'surface.spotlight': { default: 'slate.900', _dark: 'night.spotlight' },

    border: { default: 'slate.200', _dark: 'night.raised' },
    'border.subtle': { default: 'slate.100', _dark: 'whiteAlpha.100' },

    'skeleton.start': { default: 'slate.100', _dark: 'slate.800' },
    'skeleton.end': { default: 'slate.200', _dark: 'slate.700' },

    success: { default: 'ok.500', _dark: '#4ade80' },
    'success.soft': {
      default: 'ok.soft',
      _dark: 'rgba(16, 163, 127, 0.14)',
    },
    'success.line': {
      default: 'ok.line',
      _dark: 'rgba(16, 163, 127, 0.34)',
    },
    warning: { default: 'warn.500', _dark: '#fbbf24' },
    'warning.soft': {
      default: 'warn.soft',
      _dark: 'rgba(217, 119, 6, 0.14)',
    },
    'warning.line': {
      default: 'warn.line',
      _dark: 'rgba(217, 119, 6, 0.34)',
    },
    danger: { default: 'danger.500', _dark: '#f87171' },
    // The palette's own values rather than its keys: `danger.soft`
    // naming the palette's `danger.soft` refers to itself, and resolves
    // to nothing.
    'danger.soft': {
      default: '#fdebeb',
      _dark: 'rgba(220, 38, 38, 0.14)',
    },
    'danger.line': {
      default: '#fbb6b6',
      _dark: 'rgba(220, 38, 38, 0.34)',
    },
  },
  sizes: {
    // The project mark in the sidebar's brand slot.
    'nav.mark': { default: '32px', _dark: '32px' },
  },
}
