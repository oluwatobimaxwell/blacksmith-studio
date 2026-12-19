/** Which app a tab is, for calling Studio's API as it: its installation, and the API date its manifest names. */
export interface AppApiTarget {
  installationId: string
  studioApi: string
}

/** Where a call goes, or null where its path would leave the app's dated API, however it is written. */
export function appApiUrl(apiUrl: string, studioApi: string, path: string): string | null {
  const root = new URL(`/api/apps/${studioApi}/`, apiUrl)
  const url = new URL(path, root)
  return url.origin === root.origin && url.pathname.startsWith(root.pathname) && url.pathname !== root.pathname
    ? url.toString()
    : null
}
