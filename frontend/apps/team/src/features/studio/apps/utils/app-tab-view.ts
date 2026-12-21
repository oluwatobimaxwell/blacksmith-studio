import type { AppTabView } from '@/stores'

/** An outside app's tab as it first shows: its screen, at desktop width, with no file open. */
export const APP_TAB_VIEW: AppTabView = { view: 'preview', viewport: 'desktop', file: '' }
