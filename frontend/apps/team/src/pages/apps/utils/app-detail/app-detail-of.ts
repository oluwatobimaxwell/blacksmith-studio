import type { AppInstallation } from '@blacksmith/api'
import { uploadedAppRows } from '../app-rows'
import type { AppDetail } from './app-detail'
import { uploadedDetail } from './uploaded-detail'

/** The page of an app the workspace uploaded, by its id; none when the workspace has no such app. */
export function appDetailOf(installations: readonly AppInstallation[], appId: string): AppDetail | null {
  const row = uploadedAppRows(installations).find((each) => each.key === appId)
  const installation = installations.find((each) => each.app === appId)
  return row && installation?.outside ? uploadedDetail(installation, installation.outside, row) : null
}
