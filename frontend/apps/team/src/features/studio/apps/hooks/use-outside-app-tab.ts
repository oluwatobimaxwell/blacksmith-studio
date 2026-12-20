import { useMemo } from 'react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import type { StudioBranch } from '../../utils/studio-branch'
import { subjectDraftId, subjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import { appIdentityOf } from '../utils/app-identity'
import { outsideTabLabel } from '../utils/outside-tab-label'
import { chatCallOf } from '../utils/app-message'
import { appStateSlot } from '../utils/app-view-state'
import { notRunningOf } from '../utils/not-running-of'
import { useAppHostContext } from './use-app-host-context'
import { useOutsideTabs } from './use-outside-tabs'
import { useScreenReloads } from './use-screen-reloads'

/** What an outside app's tab shows: its screen, what it is told and who the app is; no screen where the app is not on
 *  for the project or does not show in this kind of chat, and none yet while the project's apps load. A dev install
 *  whose `dev` is not running says so instead, with a link to the chat it ran in for that chat's owner; `reloads` counts the times its screens changed while open. */
export function useOutsideAppTab(page: OutsidePage, subject: StudioSubject, work: StudioBranch | null) {
  const outside = useOutsideTabs(subject.kind)
  const app = outside.appOf(page)
  const context = useAppHostContext(subject, work)
  const reloads = useScreenReloads(app?.app ?? '')
  const installationId = app?.id ?? ''
  const studioApi = app?.outside.studio_api ?? ''
  const api = useMemo(() => ({ installationId, studioApi }), [installationId, studioApi])
  const chatId = subjectId(subject)
  const state = useMemo(() => appStateSlot(chatId, page), [chatId, page])
  const writes =
    app && app.outside.calls.includes(chatCallOf(subject.kind))
      ? { appName: app.outside.name, draftId: subjectDraftId(subject) }
      : undefined
  const screen = app && {
    src: app.outside.screen_url,
    title: outsideTabLabel(app.outside),
    host: { context, api, state, writes },
  }
  const p = useBuildPath()
  const stopped = notRunningOf(app?.outside)
  const notRunning = stopped && {
    ...stopped,
    chatHref: stopped.chat ? p.build(Path.ProjectStudioChat, stopped.chat) : '',
  }
  return { screen, identity: app && appIdentityOf(app.outside), isLoading: outside.isLoading, notRunning, reloads }
}
