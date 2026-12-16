import { useContext } from 'react'
import { LogHandoffContext } from './log-handoff-context'

/** How log lines reach the chat beside them; none where there is none. */
export const useLogHandoff = () => useContext(LogHandoffContext)
