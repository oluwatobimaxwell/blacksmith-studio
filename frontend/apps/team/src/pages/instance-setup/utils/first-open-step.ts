import { SETUP_STEPS } from './setup-steps'

/** Where to pick up: the first required step not done, or the review once all are. */
export function firstOpenStep(stepsDone: string[], requiredSteps: string[]): number {
  return SETUP_STEPS.findIndex(
    (step) => step.key === 'review' || (requiredSteps.includes(step.key) && !stepsDone.includes(step.key)),
  )
}
