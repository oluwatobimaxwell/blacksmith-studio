import { useEffect } from 'react'
import { studioActions, useStudioView } from '@/stores'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import { subjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import { outsideTabsOf } from '../utils/outside-tabs'
import { appTabNamesOf, keptAppTabsOf, sameAppTabNames } from '../utils/kept-app-tabs'
import { useShownApps } from './use-shown-apps'

/** The project's outside apps that show in this kind of chat: the tabs they add, each one's app by its page, and
 *  whether a page is one of theirs, which every outside page is taken to be until the list has loaded, so a tab open
 *  at load is kept. Each tab's name and icon are kept in the chat's view as the list comes, and draw the tabs until it
 *  has loaded again. */
export function useOutsideTabs(subject: StudioSubject) {
  const chatId = subjectId(subject)
  const { apps, isLoading } = useShownApps(subject.kind)
  const kept = useStudioView(chatId, 'appTabs')
  useEffect(() => {
    if (isLoading) return
    const names = appTabNamesOf(apps)
    studioActions.move(chatId, ({ appTabs }) => (sameAppTabNames(appTabs, names) ? {} : { appTabs: names }))
  }, [chatId, apps, isLoading])
  const appOf = (page: OutsidePage) => apps.find((each) => each.app === page) ?? null
  return {
    tabs: isLoading ? keptAppTabsOf(kept, subject.kind) : outsideTabsOf(apps),
    appOf,
    has: (page: OutsidePage) => isLoading || appOf(page) !== null,
    isLoading,
  }
}
