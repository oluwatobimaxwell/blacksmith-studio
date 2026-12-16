import type { WorkspaceApp } from '../types'

/** `path` on the other app. */
export function otherAppUrl(app: WorkspaceApp, path: string): string {
  return `${app.otherAppUrl.replace(/\/$/, '')}${path}`
}
