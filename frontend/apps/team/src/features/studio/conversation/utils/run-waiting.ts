/** A turn that was asked for and has not started: why, since when, and asking again now. */
export interface RunWaiting {
  reason: string
  /** When the turn was asked for. */
  since: string
  /** The chat's project, whose sandboxes the reader may look at to free one. */
  projectId: string
  /** Ask again now for a machine; left out for a reader who may not. */
  onTryAgain?: () => void
  isTryingAgain: boolean
}

interface Input {
  reason: string | null
  since: string | undefined
  projectId: string
  tryAgain: () => void
  isTryingAgain: boolean
  canTryAgain: boolean
}

/** The waiting turn, with asking again for whoever may chat on the ticket; null when nothing waits. */
export function runWaiting({
  reason,
  since,
  projectId,
  tryAgain,
  isTryingAgain,
  canTryAgain,
}: Input): RunWaiting | null {
  if (reason === null || !since) return null
  return { reason, since, projectId, onTryAgain: canTryAgain ? tryAgain : undefined, isTryingAgain }
}
