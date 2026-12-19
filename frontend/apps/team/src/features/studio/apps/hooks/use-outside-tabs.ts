import { useProjectApps } from '@/api/hooks/apps'
import { useCurrentProject } from '@/shared/hooks'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import type { StudioKind } from '../types'
import { outsideTabsOf } from '../utils/outside-tabs'

/** The project's outside apps that show in this kind of chat: the tabs they add, each one's app by its page, and
 *  whether a page is one of theirs, which every outside page is taken to be until the list has loaded, so a tab open
 *  at load is kept. */
export function useOutsideTabs(kind: StudioKind) {
  const { projectId } = useCurrentProject()
  const listed = useProjectApps(projectId).data
  const isLoading = listed === undefined
  const apps = (listed ?? []).filter((each) => each.outside.shows_in.includes(kind))
  const appOf = (page: OutsidePage) => apps.find((each) => each.app === page) ?? null
  return {
    tabs: outsideTabsOf(apps),
    appOf,
    has: (page: OutsidePage) => isLoading || appOf(page) !== null,
    isLoading,
  }
}
