import { createContext, useContext } from 'react'

/** Brings out the studio panel beside the page; absent where the page has none, or the person may not use it. */
export const StudioPanelOpenContext = createContext<(() => void) | null>(null)

export const useOpenStudioPanel = () => useContext(StudioPanelOpenContext)
