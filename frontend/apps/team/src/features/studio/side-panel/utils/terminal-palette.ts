import type { TerminalColor } from './terminal-segment'

/**
 * The colours a terminal names, for each mode, on the kit's own surfaces.
 * The hues are the kit's syntax palette (`prism-theme`), so output and code
 * read as one family; a light set and a dark set, so both stay legible.
 */
export const TERMINAL_COLORS: Record<'light' | 'dark', Record<TerminalColor, string>> = {
  light: {
    red: '#b91c1c',
    green: '#15803d',
    yellow: '#b45309',
    blue: '#1d4ed8',
    magenta: '#7c3aed',
    cyan: '#0f766e',
    white: '#0f172a',
    gray: '#64748b',
  },
  dark: {
    red: '#fca5a5',
    green: '#86efac',
    yellow: '#fcd34d',
    blue: '#93c5fd',
    magenta: '#c4b5fd',
    cyan: '#5eead4',
    white: '#f1f5f9',
    gray: '#94a3b8',
  },
}
