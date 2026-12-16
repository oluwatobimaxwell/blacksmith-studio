import { extendTheme } from '@chakra-ui/react'
import { theme as kitTheme } from '@blacksmith/ui-kit/theme'
import { INITIAL_COLOR_MODE } from '@/lib/color-mode'
import { modeToken } from '@/lib/mode-token'
import { CANVAS_COLOR, LIGHT_CANVAS_COLOR } from '@/lib/layout'

/** The kit's forge theme set in Geist, on plain neutrals like a desktop app's, light or dark as the visitor picks (dark
 *  first), with ink in place of the forge's green for the main action. */
export const siteTheme = extendTheme(
  {
    config: { initialColorMode: INITIAL_COLOR_MODE, useSystemColorMode: false },
    fonts: {
      heading: 'var(--font-geist), ui-sans-serif, system-ui, sans-serif',
      body: 'var(--font-geist), ui-sans-serif, system-ui, sans-serif',
      mono: 'var(--font-geist-mono), ui-monospace, monospace',
    },
    semanticTokens: {
      colors: {
        ink: modeToken('#111111', '#ededed'),
        'ink.subtle': modeToken('#3a3a3a', '#c2c2c2'),
        'ink.muted': modeToken('#646464', '#929292'),
        'ink.faint': modeToken('#8a8a8a', '#6f6f6f'),
        'surface.canvas': modeToken(LIGHT_CANVAS_COLOR, CANVAS_COLOR),
        'surface.paper': modeToken('#ffffff', '#131313'),
        'surface.subtle': modeToken('#f2f2f2', '#1b1b1b'),
        'surface.raised': modeToken('#ebebeb', '#202020'),
        /** Frosted, for a bar the page scrolls under. */
        'surface.frost': modeToken('rgba(250,250,250,0.82)', 'rgba(10,10,10,0.82)'),
        action: modeToken('#111111', '#f2f2f2'),
        'action.contrast': modeToken('#fafafa', '#0d0d0d'),
        border: modeToken('#e2e2e2', '#2a2a2a'),
        'border.subtle': modeToken('#ececec', '#1e1e1e'),
        'border.strong': modeToken('blackAlpha.300', 'whiteAlpha.300'),
        /** Laid over the page to lift a row or a button a step: faint on hover, then stronger. */
        wash: modeToken('blackAlpha.50', 'whiteAlpha.50'),
        'wash.strong': modeToken('blackAlpha.100', 'whiteAlpha.100'),
        'wash.stronger': modeToken('blackAlpha.200', 'whiteAlpha.200'),
        'focus.ring': modeToken('blackAlpha.600', 'whiteAlpha.600'),
      },
    },
    styles: {
      global: {
        body: { bg: 'surface.canvas', color: 'ink', WebkitFontSmoothing: 'antialiased' },
        '::selection': { bg: 'border.strong' },
      },
    },
  },
  kitTheme,
)
