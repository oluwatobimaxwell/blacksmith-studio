/** A turn that was asked for and has not started: why, and asking again now. */
export interface RunWaiting {
  reason: string
  /** Ask again now for a machine; left out for a reader who may not. */
  onTryAgain?: () => void
  isTryingAgain: boolean
}

interface Retry {
  tryAgain: () => void
  isTryingAgain: boolean
}

/** The waiting turn, with asking again for whoever may chat on the ticket; null when nothing waits. */
export function runWaiting(reason: string | null, retry: Retry, canTryAgain: boolean): RunWaiting | null {
  if (reason === null) return null
  return { reason, onTryAgain: canTryAgain ? retry.tryAgain : undefined, isTryingAgain: retry.isTryingAgain }
}
