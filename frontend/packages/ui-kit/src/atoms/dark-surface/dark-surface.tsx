import { ColorModeContext, useColorMode } from '@chakra-ui/react'
import { useMemo, type ReactNode } from 'react'

/**
 * Locks the visual color mode to dark for descendants while preserving the
 * real toggleColorMode/setColorMode from the parent context.
 *
 * Chakra's built-in `<DarkMode>` overrides toggleColorMode to a no-op, which
 * breaks any color-mode toggle button rendered inside it. Use DarkSurface
 * instead for components like NavRail/Callout that should always render dark
 * but can host interactive controls that need to flip the global mode.
 */
export interface DarkSurfaceProps {
  children: ReactNode
}

export function DarkSurface({ children }: DarkSurfaceProps) {
  const parent = useColorMode()
  const value = useMemo(() => ({ ...parent, colorMode: 'dark' as const }), [parent])
  return <ColorModeContext.Provider value={value}>{children}</ColorModeContext.Provider>
}
