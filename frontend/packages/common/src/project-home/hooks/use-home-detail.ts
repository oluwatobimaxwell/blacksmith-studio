import { useCallback, useEffect, useRef } from 'react'
import type { ProjectHomePanel } from '../types'
import { useNotificationsPanel } from './use-notifications-panel'
import { useProjectInfoPanel } from './use-project-info-panel'

export type HomeDetail = 'info' | 'notifications' | 'view' | null

/**
 * What the home's single detail slot shows: the project info, the
 * notifications, or the panel the showing view opened. Opening any one
 * shuts the others, so the slot never has two owners. The two side
 * panels shut each other through the URL; this keeps the view's panel
 * out of their way.
 */
export function useHomeDetail(viewPanel: ProjectHomePanel | undefined) {
  const { isOpen: isInfoOpen, open: openInfo, close: closeInfo } = useProjectInfoPanel()
  const { isOpen: isNotificationsOpen, open: openNotifications, close: closeNotifications } = useNotificationsPanel()
  const panelOpen = !!viewPanel?.isOpen
  const wasPanelOpen = useRef(panelOpen)
  const closeViewPanel = viewPanel?.onClose

  // Only on the view panel opening: several can come back open from a
  // reload (the side panels live in the URL, a view's panel wherever
  // the app keeps it), and the one the reader just asked for wins.
  useEffect(() => {
    if (panelOpen && !wasPanelOpen.current) {
      if (isInfoOpen) closeInfo()
      if (isNotificationsOpen) closeNotifications()
    }
    wasPanelOpen.current = panelOpen
  }, [panelOpen, isInfoOpen, isNotificationsOpen, closeInfo, closeNotifications])

  const toggleInfo = useCallback(() => {
    if (isInfoOpen) return closeInfo()
    if (panelOpen) closeViewPanel?.()
    openInfo()
  }, [isInfoOpen, panelOpen, closeViewPanel, openInfo, closeInfo])

  const toggleNotifications = useCallback(() => {
    if (isNotificationsOpen) return closeNotifications()
    if (panelOpen) closeViewPanel?.()
    openNotifications()
  }, [isNotificationsOpen, panelOpen, closeViewPanel, openNotifications, closeNotifications])

  const showing: HomeDetail = isInfoOpen ? 'info' : isNotificationsOpen ? 'notifications' : panelOpen ? 'view' : null

  return { showing, isInfoOpen, isNotificationsOpen, closeInfo, closeNotifications, toggleInfo, toggleNotifications }
}
