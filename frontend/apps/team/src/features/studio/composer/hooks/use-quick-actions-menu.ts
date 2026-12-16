import { useEffect, useState } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import { useQuickActionsRequestContext } from '../components/quick-actions-request-context'
import type { QuickActionsRequest } from './use-quick-actions-request'

/** The composer's quick actions menu: open and shut, and opened already narrowed when the studio asks for it, or when
 *  a slash is typed in the box (`slash`). */
export function useQuickActionsMenu(slash: QuickActionsRequest | null) {
  const disclosure = useDisclosure()
  const studio = useQuickActionsRequestContext()
  const [initialQuery, setInitialQuery] = useState('')
  const answer = (request: QuickActionsRequest | null) => {
    if (!request?.ask) return
    setInitialQuery(request.ask.query)
    disclosure.onOpen()
    request.take()
  }

  // Each ask is answered once, by its id.
  useEffect(() => answer(studio), [studio?.ask?.id])
  useEffect(() => answer(slash), [slash?.ask?.id])

  return {
    ...disclosure,
    initialQuery,
    onClose: () => {
      setInitialQuery('')
      disclosure.onClose()
    },
  }
}
