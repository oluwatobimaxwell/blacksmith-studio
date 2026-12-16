import type { ChakraProviderProps } from '@chakra-ui/react'

export type ProbeMode = 'light' | 'dark'

/** The colour mode the shot asks for, held whatever was saved before. */
export function forcedColorMode(mode: ProbeMode): NonNullable<ChakraProviderProps['colorModeManager']> {
  return { type: 'localStorage', ssr: false, get: () => mode, set: () => undefined }
}
