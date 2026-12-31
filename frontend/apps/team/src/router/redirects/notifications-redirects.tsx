import { Navigate, type RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'

/** Opens the notifications panel. Its own query, so the redirect on
 *  the way to the workspace keeps it. */
const OPEN_PANEL = '?notifications=1'

/**
 * The notifications used to have a page; they open in a side panel now.
 * Old links (emails, bookmarks, `/inbox` from before the page settled)
 * land on the panel instead: the workspace's outside a project, the
 * project home's inside one.
 */
export const notificationsRedirects: RouteObject[] = [
  { path: Path.Notifications, element: <Navigate to={`/${OPEN_PANEL}`} replace /> },
  { path: '/inbox', element: <Navigate to={`/${OPEN_PANEL}`} replace /> },
]

export const projectNotificationsRedirects: RouteObject[] = [
  {
    path: Path.ProjectNotifications,
    element: <Navigate to={{ pathname: '..', search: OPEN_PANEL }} relative="path" replace />,
  },
]
