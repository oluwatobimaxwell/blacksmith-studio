import { useMemo, useState } from 'react'
import type { PlusView } from '../utils/plus-view'

/** The composer's `+` menu: shut, or open on its list or on one of the pickers in it. A `\` or a `/` typed in the box
 *  opens it straight on the files or the quick actions. */
export function usePlusMenu() {
  const [view, setView] = useState<PlusView | null>(null)
  return useMemo(
    () => ({
      isOpen: view !== null,
      view: view ?? 'root',
      open: () => setView('root'),
      show: (next: PlusView) => setView(next),
      close: () => setView(null),
    }),
    [view],
  )
}

export type PlusMenu = ReturnType<typeof usePlusMenu>
