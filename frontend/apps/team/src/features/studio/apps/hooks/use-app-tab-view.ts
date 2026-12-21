import { useCallback } from 'react'
import { useStudioView, type AppTabView } from '@/stores'
import { APP_TAB_VIEW, changeAppTabView } from '../utils/app-tab-view'

/** How an outside app's tab is shown under its floating bar, kept in its chat's view in the studio store, and changing
 *  part of it. */
export function useAppTabView(chatId: string, page: string) {
  const view = useStudioView(chatId, 'appViews')[page] ?? APP_TAB_VIEW
  const change = useCallback((next: Partial<AppTabView>) => changeAppTabView(chatId, page, next), [chatId, page])
  return [view, change] as const
}
