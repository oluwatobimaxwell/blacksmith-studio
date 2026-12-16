import { useEffect, useRef } from 'react'
import { useMe } from '../../../hooks/use-me'
import { useStableCallback } from '../../../hooks/use-stable-callback'
import { ChannelKind, EventType, useChannelEvent } from '../../../realtime'
import { useMarkNotificationRead } from '../../use-mark-notification-read'
import {
  ARRIVED,
  isLookingAt,
  openTarget,
  readBrowserPermission,
  SEEN_WAIT_MS,
  seenInTabs,
  showNotice,
  type ArrivedNotice,
  type SeenInTabs,
} from '../utils'

/** Each notification that arrives pops up in the browser, unless a visible tab is already on what it is about: that
 *  tab has shown it, so it marks it read. A click on a pop-up brings the tab forward on it and marks it read. */
export function useBrowserNotices(navigate: (to: string) => void) {
  const { data: me } = useMe()
  const markRead = useMarkNotificationRead()
  const tabs = useRef<SeenInTabs | null>(null)

  useEffect(() => {
    tabs.current = seenInTabs()
    return () => tabs.current?.close()
  }, [])

  const open = useStableCallback((notice: ArrivedNotice) => {
    openTarget(notice.action_url, navigate)
    markRead.mutate({ path: { id: notice.id } })
  })

  const onMessage = useStableCallback((notice: ArrivedNotice) => {
    if (isLookingAt({ isHidden: document.hidden, path: window.location.pathname, actionUrl: notice.action_url })) {
      tabs.current?.tell(notice.id)
      markRead.mutate({ path: { id: notice.id } })
      return
    }
    if (readBrowserPermission() !== 'granted') return
    window.setTimeout(() => {
      if (!tabs.current?.has(notice.id)) showNotice(notice, () => open(notice))
    }, SEEN_WAIT_MS)
  })

  useChannelEvent<ArrivedNotice>(ChannelKind.User, me?.id ?? '', EventType.Notice, { where: ARRIVED, onMessage })
}
