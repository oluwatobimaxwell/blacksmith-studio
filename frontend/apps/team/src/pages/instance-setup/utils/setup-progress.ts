import { SETUP_STEPS } from './setup-steps'
import { stepIsDone } from './step-is-done'

/** How much of setup is done, 0 to 1. */
export function setupProgress(stepsDone: string[]): number {
  return SETUP_STEPS.filter((step) => stepIsDone(step.key, stepsDone)).length / SETUP_STEPS.length
}
