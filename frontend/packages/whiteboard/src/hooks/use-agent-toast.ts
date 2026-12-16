import { useEffect } from 'react'
import { useBoard } from '../store/board-store-context'

/** How long the line said when the agent is done stays. */
const SHOWN_MS = 3500

/** The line said when the agent is done, taken away after a moment. */
export function useAgentToast() {
  const toast = useBoard((state) => state.agentToast)
  const clear = useBoard((state) => state.clearAgentToast)
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(clear, SHOWN_MS)
    return () => clearTimeout(timer)
  }, [toast, clear])
  return toast
}
