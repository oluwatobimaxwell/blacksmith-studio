import type { QaCase } from '@blacksmith/api'

/** Which cases the list shows: all of them, or those that stand one way. */
export type QaCaseFilter = 'all' | 'untested' | 'failed' | 'passed'

const LABEL: Record<QaCaseFilter, string> = {
  all: 'All',
  untested: 'To test',
  failed: 'Failed',
  passed: 'Passed',
}

/** The filters with how many cases each holds, in the order they read. A result nobody has is left out. */
export function qaCaseFilters(cases: readonly QaCase[]) {
  const count = (filter: QaCaseFilter) => filterQaCases(cases, filter).length
  return (['all', 'untested', 'failed', 'passed'] as const)
    .map((value) => ({ value, label: `${LABEL[value]} ${count(value)}` }))
    .filter((option) => option.value === 'all' || !option.label.endsWith(' 0'))
}

export function filterQaCases(cases: readonly QaCase[], filter: QaCaseFilter): QaCase[] {
  return filter === 'all' ? [...cases] : cases.filter((each) => each.result === filter)
}
