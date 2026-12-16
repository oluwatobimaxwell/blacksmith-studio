/** Where something an assistant set up goes: the wizard open beside their thread. */
export interface SetupTarget<T> {
  /** Whether this call's set-up should fill the wizard as its card shows; once per call at most. */
  shouldApply: (callId: string, setup: T) => boolean
  apply: (callId: string, setup: T) => void
}
