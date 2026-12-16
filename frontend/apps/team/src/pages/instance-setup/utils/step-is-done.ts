import type { SetupStepKey } from './setup-steps'

/** Whether a step is done: the welcome once the code is in, the review never, the rest once the backend says so. */
export function stepIsDone(key: SetupStepKey, stepsDone: string[]): boolean {
  if (key === 'welcome') return true
  return key !== 'review' && stepsDone.includes(key)
}
