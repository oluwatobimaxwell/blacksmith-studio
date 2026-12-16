import type { DisciplineSettings } from '@blacksmith/api'
import { FOCUS_LABEL, PROJECT_FOCUSES } from '@blacksmith/common'

/** What a discipline is, under its name: its own description, else whether its people work on the code, naming the focus
 *  only when the discipline's name does not already say it. */
export function disciplineSummary(discipline: DisciplineSettings): string {
  if (discipline.description) return discipline.description
  const focus = PROJECT_FOCUSES.find((value) => value === discipline.focus)
  if (!focus) return 'Not on the code'
  return FOCUS_LABEL[focus] === discipline.label ? 'Works on the code' : `Works on the code as ${FOCUS_LABEL[focus]}`
}
