import type { WorkspaceApp } from '../types'

/** Whether a workspace of this kind is used in this app. */
export function isInApp(app: WorkspaceApp, kind: string | undefined): boolean {
  return !!kind && (app.kinds as readonly string[]).includes(kind)
}
