import { useEffect, useState } from 'react'
import { useQuickActionsRequestContext } from '../components/quick-actions-request-context'
import type { QuickActionsRequest } from './use-quick-actions-request'
import type { PlusMenu } from './use-plus-menu'

/** The quick actions in the `+` menu, opened already narrowed when the studio asks for them, or when a slash is typed
 *  in the box (`slash`). */
export function useQuickActionsMenu(slash: QuickActionsRequest | null, menu: PlusMenu) {
  const studio = useQuickActionsRequestContext()
  const [initialQuery, setInitialQuery] = useState('')
  const answer = (request: QuickActionsRequest | null) => {
    if (!request?.ask) return
    setInitialQuery(request.ask.query)
    menu.show('actions')
    request.take()
  }

  // Each ask is answered once, by its id.
  useEffect(() => answer(studio), [studio?.ask?.id])
  useEffect(() => answer(slash), [slash?.ask?.id])

  return {
    initialQuery,
    /** Forgets the narrowing, for the next time the actions open from the menu. */
    clear: () => setInitialQuery(''),
  }
}
