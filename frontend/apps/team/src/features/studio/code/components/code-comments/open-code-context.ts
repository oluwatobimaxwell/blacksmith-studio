import { createContext, useContext } from 'react'

/** Opens a file on the studio's Code page, at a line when given, or the page alone for a folder; absent outside the
 *  studio. */
export const OpenCodeContext = createContext<((path: string | null, line?: number) => void) | null>(null)

export const useOpenCode = () => useContext(OpenCodeContext)
