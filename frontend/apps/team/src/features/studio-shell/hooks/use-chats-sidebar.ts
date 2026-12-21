import { useMemo, useState } from 'react'
import type { ChatsArea } from '@/features/studio-panel'
import { useBelowBreakpoint, useStableCallback } from '@/shared/hooks'
import { studioActions, useChatsShown } from '@/stores'

/** Whether the chats run down the studio's left, kept with the studio: shown on a wide screen, hidden on a narrow one
 *  until asked for. On a phone, where they cover the studio, they go away once a chat is picked. They list the kind of
 *  chat the studio shows, `shown`, until switched to the other, and again whenever the studio turns to the other; on
 *  another page, `shown` is null and they keep the kind they had. */
export function useChatsSidebar(shown: ChatsArea | null) {
  const isNarrow = useBelowBreakpoint('lg')
  const isPhone = useBelowBreakpoint('md')
  const isOpen = useChatsShown() ?? !isNarrow
  const [area, setArea] = useState<ChatsArea>(shown ?? 'code')
  const [lastShown, setLastShown] = useState(shown)
  if (shown && shown !== lastShown) {
    setLastShown(shown)
    setArea(shown)
  }
  const toggle = useStableCallback(() => studioActions.showChats(!isOpen))
  const closeOnPhone = useStableCallback(() => {
    if (isPhone) studioActions.showChats(false)
  })
  return useMemo(
    () => ({ isOpen, isPhone, toggle, closeOnPhone, area, showArea: setArea }),
    [isOpen, isPhone, toggle, closeOnPhone, area],
  )
}

export type ChatsSidebarState = ReturnType<typeof useChatsSidebar>
