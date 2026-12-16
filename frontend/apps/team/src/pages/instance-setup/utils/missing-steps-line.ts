import { formatList } from '@blacksmith/common/utils'
import { SETUP_STEPS } from './setup-steps'

/** The steps still to do, by name. */
export function missingStepsLine(missing: string[]): string {
  const names = SETUP_STEPS.filter((step) => missing.includes(step.key)).map((step) => step.label)
  return `Still to do: ${formatList(names)}.`
}
