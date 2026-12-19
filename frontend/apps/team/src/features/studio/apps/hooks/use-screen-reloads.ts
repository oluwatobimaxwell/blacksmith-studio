import { useMemo, useState } from 'react'
import { ChannelKind, EventType, useChannelEvent } from '@blacksmith/common/realtime'
import { AppNews } from '@/api/hooks/apps'
import { useCurrentProject } from '@/shared/hooks'

/** How many times the app's screen files changed while its tab was open, as a dev install's do when its developer
 *  saves; a change of this count reloads the tab. */
export function useScreenReloads(appKey: string) {
  const { projectId } = useCurrentProject()
  const [reloads, setReloads] = useState(0)
  const where = useMemo(() => ({ action: AppNews.ScreensChanged, app: appKey }), [appKey])
  useChannelEvent(ChannelKind.Project, appKey ? projectId : '', EventType.App, {
    onMessage: () => setReloads((count) => count + 1),
    where,
  })
  return reloads
}
