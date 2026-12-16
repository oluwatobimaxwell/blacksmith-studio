import { matchPath } from 'react-router-dom'
import { Path } from '@/router/paths'

/** Whether an address is one of the settings modals: the account's, or a workspace's. */
export function isSettingsModal(to: string): boolean {
  return to.startsWith(Path.Settings) || Boolean(matchPath({ path: Path.OrgSettings, end: false }, to))
}
