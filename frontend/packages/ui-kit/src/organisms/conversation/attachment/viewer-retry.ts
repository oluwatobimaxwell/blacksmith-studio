import { createContext, useContext } from 'react'

/** Loads the file being viewed again, from the start; none where nothing can. */
export const ViewerRetry = createContext<(() => void) | null>(null)

export function useViewerRetry(): (() => void) | null {
  return useContext(ViewerRetry)
}
