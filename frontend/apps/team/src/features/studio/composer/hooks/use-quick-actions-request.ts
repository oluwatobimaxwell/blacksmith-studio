import { useCallback, useMemo, useState } from 'react'

export interface QuickActionsAsk {
  /** What the menu's search starts with, to narrow it to the actions that fit. */
  query: string
  /** A new id per ask, so asking the same thing twice opens it twice. */
  id: number
}

/** Asking the composer, from elsewhere in the studio, to open its quick actions already narrowed, or to run a skill
 *  straight away with `send`, with the chat shown first by `showChat`. The menu takes the ask when it is on screen to
 *  answer it. */
export function useQuickActionsRequest(showChat: () => void, send: (command: string) => void) {
  const [ask, setAsk] = useState<QuickActionsAsk | null>(null)
  const open = useCallback(
    (query: string) => {
      showChat()
      setAsk((was) => ({ query, id: (was?.id ?? 0) + 1 }))
    },
    [showChat],
  )
  const run = useCallback(
    (command: string) => {
      showChat()
      send(command)
    },
    [showChat, send],
  )
  const take = useCallback(() => setAsk(null), [])
  return useMemo(() => ({ ask, open, run, take }), [ask, open, run, take])
}

export type QuickActionsRequest = ReturnType<typeof useQuickActionsRequest>
