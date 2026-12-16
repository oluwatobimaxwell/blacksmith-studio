import { extendTheme, type ThemeConfig } from '@chakra-ui/react'
import { space } from '../space'

/** What a forge-shaped theme folder exports (`../forge`, `../sage`). */
export interface ForgeShapedParts {
  colors: object
  fonts: object
  letterSpacings: object
  lineHeights: object
  radii: object
  shadows: object
  sizes: object
  semanticTokens: object
  styles: object
  transition: object
  layerStyles: object
  textStyles: object
  components: object
}

/** A Chakra theme from a forge-shaped folder, on the shared space scale. */
export function forgeShapedTheme(parts: ForgeShapedParts, config: ThemeConfig) {
  return extendTheme({
    config,
    space,
    colors: parts.colors,
    fonts: parts.fonts,
    letterSpacings: parts.letterSpacings,
    lineHeights: parts.lineHeights,
    radii: parts.radii,
    shadows: parts.shadows,
    sizes: parts.sizes,
    semanticTokens: parts.semanticTokens,
    styles: parts.styles,
    transition: parts.transition,
    layerStyles: parts.layerStyles,
    textStyles: parts.textStyles,
    components: parts.components,
  })
}
