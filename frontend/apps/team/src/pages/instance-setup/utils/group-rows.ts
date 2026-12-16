import type { StepValue } from '@blacksmith/api'
import type { FieldGroup } from './field-groups'

export interface RowGroup extends Omit<FieldGroup, 'names'> {
  rows: StepValue[]
}

/** A step's values set out in its groups, in the groups' order. Values no group names go in a last group of their own. */
export function groupRows(rows: StepValue[], groups: FieldGroup[] = []): RowGroup[] {
  const byName = new Map(rows.map((row) => [row.name, row]))
  const grouped = groups
    .map(({ names, ...group }) => ({ ...group, rows: names.flatMap((name) => byName.get(name) ?? []) }))
    .filter((group) => group.rows.length > 0)
  const named = new Set(groups.flatMap((group) => group.names))
  const rest = rows.filter((row) => !named.has(row.name))
  return rest.length ? [...grouped, { rows: rest }] : grouped
}
