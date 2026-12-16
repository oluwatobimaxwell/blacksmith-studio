/** Whether this browser may show notifications: asked, granted, refused, or unable to. */
export type BrowserPermission = NotificationPermission | 'unsupported'

export function readBrowserPermission(): BrowserPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}
