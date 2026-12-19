import { useMemo } from 'react'
import type { StudioBranch } from '../../utils/studio-branch'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import { useAppHostContext } from './use-app-host-context'
import { useOutsideTabs } from './use-outside-tabs'

/** What an outside app's tab shows: its screen and what it is told; none where the app is not on for the project or
 *  does not show in this kind of chat. */
export function useOutsideAppTab(page: OutsidePage, subject: StudioSubject, work: StudioBranch | null) {
  const app = useOutsideTabs(subject.kind).appOf(page)
  const context = useAppHostContext(subject, work)
  const installationId = app?.id ?? ''
  const studioApi = app?.outside.studio_api ?? ''
  const api = useMemo(() => ({ installationId, studioApi }), [installationId, studioApi])
  if (!app) return null
  return { src: app.outside.screen_url, title: app.outside.group.label, context, api }
}
