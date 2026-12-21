import type { FilterOption } from '@blacksmith/common/filter-menu'
import { BOARD_FILTERS, type BoardFilter, type BoardFilterCounts } from '../hooks/use-board-filter'

/** The board's status filter as a menu's choices, each with how many it holds. A filter is offered once it would select something, and the picked one stays, so clearing the last
 *  matching task does not pull the choice out from under the reader. */
export function boardFilterOptions(counts: BoardFilterCounts, active: BoardFilter): FilterOption[] {
  return BOARD_FILTERS.filter((each) => each.value === 'all' || each.value === active || counts[each.value] > 0).map(
    (each) => ({
      value: each.value,
      label: `${each.label} ${counts[each.value]}`,
      short: each.label,
    }),
  )
}
