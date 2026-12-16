import { useEffect, useMemo, useRef, useState } from 'react'
import { usePickerKeys } from '@blacksmith/common/picker-menu'
import { actionsByGroup } from '../utils/actions-by-group'
import { searchActions } from '../utils/search-actions'
import { type QuickAction } from '../utils/quick-action'

/** Searching the quick actions: what is typed narrows them, the arrows move through the ones that can run, Enter runs
 *  the one marked, Escape closes. The marked one is kept in view. */
export function useQuickActionsSearch(
  actions: readonly QuickAction[],
  onPick: (action: QuickAction) => void,
  onClose: () => void,
  initialQuery = '',
) {
  const [query, setQuery] = useState(initialQuery)
  const found = useMemo(() => searchActions(actions, query), [actions, query])
  const groups = useMemo(() => actionsByGroup(found), [found])
  // The order the arrows walk, as the groups show them, past what cannot run.
  const runnable = useMemo(
    () => groups.flatMap((each) => each.actions).filter((action) => !action.disabledReason),
    [groups],
  )
  const listRef = useRef<HTMLDivElement | null>(null)
  const { active, setActive } = usePickerKeys({
    count: runnable.length,
    resetOn: query,
    onPick: (index) => {
      const action = runnable[index]
      if (action) onPick(action)
    },
    onDismiss: onClose,
  })

  useEffect(() => {
    listRef.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  return {
    query,
    setQuery,
    groups,
    isEmpty: found.length === 0,
    listRef,
    isActive: (action: QuickAction) => runnable[active] === action,
    mark: (action: QuickAction) => {
      const index = runnable.indexOf(action)
      if (index !== -1) setActive(index)
    },
  }
}
