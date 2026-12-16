export const styles = {
  global: {
    /**
     * `--app-dvh` — one screen's height, honestly measured.
     *
     * On mobile Safari and Chrome `100vh` is the height the viewport has
     * when the browser chrome is *retracted*, so a full-height surface
     * is taller than what you can actually see and its bottom edge sits
     * under the URL bar. On a call that is the leave button; on a
     * conversation it is the composer.
     *
     * The declaration pair is the point. `dvh` has been supported since
     * Safari 15.4 and Chrome 108, but a browser without it must still
     * get a height — so `100vh` lands first and the `@supports` block
     * upgrades it. Written once here because a Chakra style prop cannot
     * express two declarations for the same property, which is why
     * every full-height surface in the app carried a single unhedged
     * viewport unit before this.
     *
     * Reach for it as the `screen` size token (`h="screen"`), or as the
     * variable directly inside a `calc()`.
     */
    ':root': {
      '--app-dvh': '100vh',
    },
    '@supports (height: 100dvh)': {
      ':root': {
        '--app-dvh': '100dvh',
      },
    },
    body: {
      bg: 'surface.canvas',
      color: 'ink',
      fontFamily: 'body',
      fontSize: '16px',
      lineHeight: 1.55,
      letterSpacing: '-0.005em',
      fontFeatureSettings: `'cv11', 'ss01', 'ss03'`,
      WebkitFontSmoothing: 'antialiased',
      MozOsxFontSmoothing: 'grayscale',
      minHeight: 'var(--app-dvh)',
    },
    '*, *::before, *::after': {
      boxSizing: 'border-box',
    },
    // Hide native scrollbars everywhere while keeping the scroll
    // behaviour intact — long channel lists, inner-scroll panes, and
    // the workspace shell all stay usable with a mouse wheel /
    // trackpad / keyboard, but no visual bar competes with the app's
    // own chrome. Applied cross-browser.
    '*': {
      scrollbarWidth: 'none',
      msOverflowStyle: 'none',
    },
    '*::-webkit-scrollbar': {
      display: 'none',
    },
    '::selection': {
      bg: 'artemis.100',
      color: 'artemis.700',
    },
    '@media (prefers-reduced-motion: reduce)': {
      '*, *::before, *::after': {
        animationDuration: '0.01ms !important',
        animationIterationCount: '1 !important',
        transitionDuration: '0.01ms !important',
        scrollBehavior: 'auto !important',
      },
    },
  },
}
