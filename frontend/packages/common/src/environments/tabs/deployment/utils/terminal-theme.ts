import type { ITheme } from '@xterm/xterm'

/** A kit colour token's value as the page has it now, for xterm, which takes colours rather than tokens. */
function token(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--chakra-colors-${name}`).trim()
  return value || fallback
}

/** The terminal in the kit's colours: its canvas behind, its ink in front, and the brand for the cursor. */
export function terminalTheme(): ITheme {
  return {
    background: token('surface-canvas', '#0d0d0d'),
    foreground: token('ink', '#e5e5e5'),
    cursor: token('brand', '#4ade80'),
    selectionBackground: token('surface-subtle', '#262626'),
  }
}
