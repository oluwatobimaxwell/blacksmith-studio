import { isInApp, otherAppUrl } from '../../workspace-app/utils'
import type { WorkspaceApp, WorkspaceKind } from '../../workspace-app/types'
import { describeHost } from '../../utils/describe-host'
import { WORKSPACE_KIND_PARAM, WORKSPACE_SETUP_PATH } from './requested-kind'

/** Where the picked kind continues and that place's host, when it lives in the other app: that app's setup, already
 *  on the kind. */
export function handoffFor(kind: WorkspaceKind, app: WorkspaceApp): { url: string; host: string } | undefined {
  if (isInApp(app, kind)) return undefined
  const url = otherAppUrl(app, `${WORKSPACE_SETUP_PATH}?${WORKSPACE_KIND_PARAM}=${kind}`)
  return { url, host: describeHost(url) }
}
