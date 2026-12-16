import { createContext } from 'react'

/** Opens a threat where the studio shows threats, its Security tab; absent outside a codebase chat's studio. */
export const OpenThreatContext = createContext<((key: string) => void) | null>(null)
