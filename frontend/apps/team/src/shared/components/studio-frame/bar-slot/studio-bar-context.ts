import { createContext, useContext } from 'react'
import type { StudioBarState } from './hooks/use-studio-bar-state'

export const StudioBarContext = createContext<StudioBarState | null>(null)

/** The bar's slot for the open page, outside a studio none. */
export function useStudioBar(): StudioBarState | null {
  return useContext(StudioBarContext)
}
