import { useCallback, useEffect, useState } from 'react'
import { readBrowserPermission, type BrowserPermission } from '../utils'

/** This browser's answer about notifications, kept current when it changes in the browser's own settings, and
 *  `ask`, which puts the question. Only ever called from a click. */
export function useBrowserPermission() {
  const [permission, setPermission] = useState<BrowserPermission>(readBrowserPermission)
  const isSupported = permission !== 'unsupported'

  useEffect(() => {
    if (!isSupported || !navigator.permissions) return undefined
    let status: PermissionStatus | null = null
    let isActive = true
    const reread = () => setPermission(readBrowserPermission())
    navigator.permissions
      .query({ name: 'notifications' })
      .then((found) => {
        if (!isActive) return
        status = found
        found.addEventListener('change', reread)
      })
      .catch(() => undefined)
    return () => {
      isActive = false
      status?.removeEventListener('change', reread)
    }
  }, [isSupported])

  const ask = useCallback(async () => {
    if (!isSupported) return
    setPermission(await Notification.requestPermission())
  }, [isSupported])

  return { permission, ask }
}
