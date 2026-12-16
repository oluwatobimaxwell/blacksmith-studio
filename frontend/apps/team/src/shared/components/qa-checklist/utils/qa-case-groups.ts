import type { QaCase } from '@blacksmith/api'

export interface QaCaseGroup {
  kind: QaCase['kind']
  label: string
  cases: QaCase[]
}

const LABEL: Record<QaCase['kind'], string> = {
  ticket: 'From the ticket',
  regression: 'Regression checks',
}

/** The checklist in the order it is run: the ticket's own cases, then the
 *  checks that what else uses the change still works. Empty groups are left out. */
export function qaCaseGroups(cases: readonly QaCase[]): QaCaseGroup[] {
  return (['ticket', 'regression'] as const)
    .map((kind) => ({ kind, label: LABEL[kind], cases: cases.filter((each) => each.kind === kind) }))
    .filter((group) => group.cases.length > 0)
}

/** How far a group has got, over all its cases: "1 of 4 passed". */
export function qaGroupTally(group: QaCaseGroup): string {
  return `${group.cases.filter((each) => each.result === 'passed').length} of ${group.cases.length} passed`
}
