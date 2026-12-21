import { createContext, useContext } from 'react'
import type { AppAgent } from '../utils/app-agent'

/** The chat's agent, for the app tabs beside it; null outside a studio. */
export const AppAgentContext = createContext<AppAgent | null>(null)

export const useAppAgentContext = () => useContext(AppAgentContext)
