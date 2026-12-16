import { parseStepRecord, stepText } from './step-record'

/** A plan the teammate presented with `ExitPlanMode`, for the developer to approve or send back. */
export interface PresentedPlan {
  /** The plan, as markdown. */
  plan: string
}

/** The plan kept on a `plan` step, or null when the line is not one. */
export function parsePresentedPlan(line: string): PresentedPlan | null {
  const plan = stepText(parseStepRecord(line)?.plan)
  return plan ? { plan } : null
}
