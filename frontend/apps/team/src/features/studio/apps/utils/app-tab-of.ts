import type { ProjectApp } from '@blacksmith/api'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import { appKeyOf } from './app-key-of'

/** The tab an app opens in from a chat: the chat's own dev install of it, as the chat builds it, or else the app on
 *  for the project; null for one with neither. */
export function appTabOf(apps: readonly ProjectApp[], key: string, sessionId: string): OutsidePage | null {
  const building = apps.find(
    (each) => each.app !== key && appKeyOf(each.app) === key && each.outside.development?.chat?.id === sessionId,
  )
  const tab = building ?? apps.find((each) => each.app === key)
  return tab ? (tab.app as OutsidePage) : null
}
