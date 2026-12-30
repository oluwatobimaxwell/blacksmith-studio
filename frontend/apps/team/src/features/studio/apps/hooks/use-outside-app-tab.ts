import { useCallback, useMemo } from 'react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import type { StudioBranch } from '../../utils/studio-branch'
import { subjectDraftId, subjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import { appIdentityOf } from '../utils/app-identity'
import { outsideTabLabel } from '../utils/outside-tab-label'
import { chatCallOf } from '../utils/app-message'
import { appStateSlot } from '../utils/app-view-state'
import { onRoute } from '../utils/app-tab-route'
import { changeAppTabView } from '../utils/app-tab-view'
import { useAppTabView } from './use-app-tab-view'
import { notRunningOf } from '../utils/not-running-of'
import { useAppHostContext } from './use-app-host-context'
import { useOutsideTabs } from './use-outside-tabs'
import { useScreenReloads } from './use-screen-reloads'
import { useAppTabEditing } from './use-app-tab-editing'

/** What an outside app's tab shows: its screen, what it is told and who the app is; no screen where the app is not on
 *  for the project or does not show in this kind of chat, and none yet while the project's apps load. A dev install
 *  whose `dev` is not running says so instead, with starting it in this chat for its developer, the chat woken if it
 *  ended, and a link to another chat it ran in for that chat's owner; `screenKey` changes whenever the screen must
 *  start again. Someone who can edit the app gets `editing`: its floating bar, and the agent framed round it while it
 *  works on the app. */
export function useOutsideAppTab(page: OutsidePage, subject: StudioSubject, work: StudioBranch | null) {
  const outside = useOutsideTabs(subject)
  const app = outside.appOf(page)
  const context = useAppHostContext(subject, work)
  const reloads = useScreenReloads(app?.app ?? '')
  const editing = useAppTabEditing(app, subject)
  const installationId = app?.id ?? ''
  const studioApi = app?.outside.studio_api ?? ''
  const api = useMemo(() => ({ installationId, studioApi }), [installationId, studioApi])
  const chatId = subjectId(subject)
  const state = useMemo(() => appStateSlot(chatId, page), [chatId, page])
  const [{ route }] = useAppTabView(chatId, page)
  const keepRoute = useCallback((next: string) => changeAppTabView(chatId, page, { route: next }), [chatId, page])
  const writes =
    app && app.outside.calls.includes(chatCallOf(subject.kind))
      ? { appName: app.outside.name, draftId: subjectDraftId(subject) }
      : undefined
  const screen = app && {
    src: onRoute(app.outside.screen_url, route),
    title: outsideTabLabel(app.outside),
    host: { context, api, state, writes, pickScript: editing?.pickScript, keepRoute },
  }
  const p = useBuildPath()
  const stopped = notRunningOf(app?.outside)
  const ranElsewhere = stopped?.chat && stopped.chat.sessionId !== chatId ? stopped.chat : null
  const notRunning = stopped && {
    ...stopped,
    chatHref: ranElsewhere ? p.build(Path.ProjectStudioChat, ranElsewhere) : '',
    runHere:
      subject.kind === 'session' && stopped.sourceApp
        ? { target: subject, sourceApp: stopped.sourceApp, name: stopped.name }
        : null,
  }
  return {
    screen,
    identity: app && appIdentityOf(app.outside),
    isLoading: outside.isLoading,
    notRunning,
    /** Changes whenever the screen must start again: its files changed, or it can now be offered picking, which a
     *  screen is told only as it starts. */
    screenKey: `${app?.outside.screen_url}#${reloads}#${editing?.pickScript ? 'pick' : ''}`,
    editing,
  }
}
