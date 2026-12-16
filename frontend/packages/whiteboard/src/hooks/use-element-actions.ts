import { useMemo } from 'react'
import { useBoardApi } from '../store/board-store-context'
import { elementActions } from '../store/element-actions'

/** The actions on what is selected, for the open board. */
export function useElementActions() {
  const store = useBoardApi()
  return useMemo(() => elementActions(store), [store])
}
