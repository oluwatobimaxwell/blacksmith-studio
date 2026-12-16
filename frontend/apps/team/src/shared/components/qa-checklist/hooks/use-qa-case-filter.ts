import { useMemo, useState } from 'react'
import type { QaCase } from '@blacksmith/api'
import { filterQaCases, qaCaseFilters, qaCaseGroups, qaGroupTally, type QaCaseFilter } from '../utils'

/**
 * Narrowing the checklist to what is left, what failed or what passed, and the case to test next: the first one not
 * yet tested, in the order the checklist is run. A filter that empties out (the last failure fixed) falls back to all.
 */
export function useQaCaseFilter(cases: readonly QaCase[]) {
  const [chosen, setFilter] = useState<QaCaseFilter>('all')
  return useMemo(() => {
    const options = qaCaseFilters(cases)
    const filter = options.some((option) => option.value === chosen) ? chosen : 'all'
    const whole = qaCaseGroups(cases)
    const ordered = whole.flatMap((group) => group.cases)
    return {
      filter,
      setFilter,
      options,
      groups: qaCaseGroups(filterQaCases(cases, filter)),
      /** Each group's tally over all its cases, whatever the filter shows: "1 of 4 passed". */
      tallyOf: new Map(whole.map((group) => [group.kind, qaGroupTally(group)])),
      /** Where each case sits in the run order, from 1, for its number. */
      positionOf: new Map(ordered.map((each, index) => [each.id, index + 1])),
      nextCaseId: ordered.find((each) => each.result === 'untested')?.id ?? null,
    }
  }, [cases, chosen])
}
