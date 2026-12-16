import { createContext } from 'react'
import type { LogHandoff } from './log-snippet'

/** Hands log lines to the chat beside them, from whatever holds the logs; none where there is no chat to take them,
 *  and the logs offer nothing to pick. */
export const LogHandoffContext = createContext<LogHandoff | null>(null)
