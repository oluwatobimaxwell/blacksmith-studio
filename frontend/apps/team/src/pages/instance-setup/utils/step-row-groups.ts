import type { StepValue } from '@blacksmith/api'
import { FIELD_GROUPS } from './field-groups'
import { groupRows, type RowGroup } from './group-rows'
import type { ValuesStepKey } from './values-step-copy'

/** The value that holds a step's choice: picked from its rows, never typed in a field. */
export const STEP_CHOICE: Partial<Record<ValuesStepKey, string>> = { sign_in: 'SIGN_IN_METHOD' }

/** A step's fields in their cards, without its choice's value, and without the cards of a choice not picked. */
export function stepRowGroups(step: ValuesStepKey, rows: StepValue[], picked: string | undefined): RowGroup[] {
  const groups = FIELD_GROUPS[step] ?? []
  const hidden = new Set([
    STEP_CHOICE[step],
    ...groups.filter((group) => group.preset && group.preset !== picked).flatMap((group) => group.names),
  ])
  return groupRows(
    rows.filter((row) => !hidden.has(row.name)),
    groups.filter((group) => !group.preset || group.preset === picked),
  )
}
