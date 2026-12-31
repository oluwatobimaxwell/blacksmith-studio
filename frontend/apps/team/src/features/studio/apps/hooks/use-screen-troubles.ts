import { useState } from 'react'
import type { AppScreenError } from '@blacksmith/apps-sdk/protocol'

/** The last error an app's screen told of, until dismissed or reloaded: one that took it down stands in its place;
 *  each reload is a new attempt that mounts the frame afresh. */
export function useScreenTroubles() {
  const [error, setError] = useState<AppScreenError | null>(null)
  const [attempt, setAttempt] = useState(0)
  return {
    crash: error && !error.isShown ? error : null,
    shown: error?.isShown ? error : null,
    attempt,
    onError: setError,
    dismiss: () => setError(null),
    reload: () => {
      setError(null)
      setAttempt((count) => count + 1)
    },
  }
}
