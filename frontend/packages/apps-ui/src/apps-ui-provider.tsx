import { ChakraProvider } from '@chakra-ui/react'
import '@blacksmith/ui-kit/fonts.css'
import { forcedColorMode, theme, type ColorMode } from '@blacksmith/ui-kit/theme'
import { useMemo, type ReactNode } from 'react'
import { FollowColorMode } from './color-mode/follow-color-mode'

export interface AppsUiProviderProps {
  /** Studio's mode, from the screen's host context. */
  colorMode: ColorMode
  children: ReactNode
}

/** The kit's theme and typefaces for an app's screen, light or dark as Studio is. `renderApp` from
 *  `@blacksmith/apps-react` puts it around the app already. */
export function AppsUiProvider({ colorMode, children }: AppsUiProviderProps) {
  const manager = useMemo(() => forcedColorMode(colorMode), [])
  return (
    <ChakraProvider theme={theme} colorModeManager={manager}>
      <FollowColorMode mode={colorMode} />
      {children}
    </ChakraProvider>
  )
}
