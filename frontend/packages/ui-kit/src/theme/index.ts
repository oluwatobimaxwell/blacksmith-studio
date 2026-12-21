import { extendTheme, type ThemeConfig } from '@chakra-ui/react'
import { colors } from './colors'
import { fonts, letterSpacings, lineHeights, radii, shadows, sizes } from './foundations'
import { semanticTokens } from './semantic-tokens'
import { space } from './space'
import { styles } from './styles'
import { components } from './components'
import { layerStyles } from './layer-styles'
import { textStyles } from './text-styles'
import * as forge from './forge'
import * as sage from './sage'
import * as studio from './studio'
import { themeName } from './theme-name'
import { forgeShapedTheme } from './utils/forge-shaped-theme'

export { gradients, ringPulse } from './gradients'
export { HINT_PLACEHOLDER } from './utils/hint-placeholder'
export { tokenAt, tokenVar } from './utils/token-var'
export { forcedColorMode, type ColorMode } from './utils/forced-color-mode'

/**
 * Dark by default, and only by default: `initialColorMode` is the
 * answer for a reader who has not given one, and Chakra keeps theirs
 * in `localStorage` the moment they do.
 *
 * `useSystemColorMode` stays off deliberately. Following the OS would
 * hand the product's own first impression to a setting made for
 * somebody's calendar app, and every surface here is designed and
 * checked dark first.
 */
const config: ThemeConfig = {
  initialColorMode: 'dark',
  useSystemColorMode: false,
}

/** The pre-forge theme. Deleted once forge is signed off. */
export const classicTheme = extendTheme({
  config,
  colors,
  fonts,
  letterSpacings,
  lineHeights,
  radii,
  shadows,
  sizes,
  space,
  semanticTokens,
  styles,
  layerStyles,
  textStyles,
  components,
})

/** Forge tokens, foundations, global styles and primitives. */
export const forgeTheme = forgeShapedTheme(forge, config)

/** Forge on cool greys, with paper that lifts on a soft shadow and the
 *  green left to the brand. */
export const sageTheme = forgeShapedTheme(sage, { ...config, initialColorMode: 'light' })

/** Blacksmith Studio's own look, which its app names itself rather than through `VITE_THEME`: a softer dark grey,
 *  neutral buttons and small corners. Everything else on the kit keeps forge. */
export const studioTheme = forgeShapedTheme(studio, config)

const THEMES = { classic: classicTheme, forge: forgeTheme, sage: sageTheme }

/** Picked by `VITE_THEME`: forge by default, `classic` or `sage` by name. */
export const theme = THEMES[themeName]

export { themeName, isForgeBased, resolveThemeName, type ThemeName } from './theme-name'

export default theme
