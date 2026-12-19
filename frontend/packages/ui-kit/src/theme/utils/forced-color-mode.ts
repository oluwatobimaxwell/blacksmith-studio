import type { ChakraProviderProps } from '@chakra-ui/react'

export type ColorMode = 'light' | 'dark'

/** A colour mode given from outside and never stored, so whatever was saved before has no say: a Studio app's
 *  screen follows Studio's, and a probe shot takes the one it asks for. */
export function forcedColorMode(mode: ColorMode): NonNullable<ChakraProviderProps['colorModeManager']> {
  return { type: 'localStorage', ssr: false, get: () => mode, set: () => undefined }
}
