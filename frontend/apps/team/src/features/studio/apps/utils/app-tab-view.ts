import { studioActions, type AppTabView } from '@/stores'

/** An outside app's tab as it first shows: its screen, at desktop width, on its manifest's route, with no file open. */
export const APP_TAB_VIEW: AppTabView = { view: 'preview', viewport: 'desktop', file: '', route: '' }

/** An outside app's tab's view in its chat, `next` put in it. */
export function changeAppTabView(chatId: string, page: string, next: Partial<AppTabView>) {
  studioActions.move(chatId, ({ appViews }) =>
    Object.entries(next).every(([field, value]) => appViews[page]?.[field as keyof AppTabView] === value)
      ? {}
      : { appViews: { ...appViews, [page]: { ...APP_TAB_VIEW, ...appViews[page], ...next } } },
  )
}
