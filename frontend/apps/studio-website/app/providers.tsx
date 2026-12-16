'use client'

import { ChakraProvider, createLocalStorageManager } from '@chakra-ui/react'
import { EmotionRegistry } from '@blacksmith/common/emotion-registry'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { COLOR_MODE_STORAGE_KEY } from '@/lib/color-mode'
import { siteTheme } from './theme'

/** Remembers the visitor's light or dark choice between visits. */
const COLOR_MODE_MANAGER = createLocalStorageManager(COLOR_MODE_STORAGE_KEY)

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { mutations: { retry: 0 } } }))
  return (
    <EmotionRegistry>
      <ChakraProvider theme={siteTheme} colorModeManager={COLOR_MODE_MANAGER}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </ChakraProvider>
    </EmotionRegistry>
  )
}
