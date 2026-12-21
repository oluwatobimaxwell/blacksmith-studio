import { matchPath } from 'react-router-dom'
import { Path } from '@/router/paths'

/** Whether an address opens over the page the reader is on, so closing it comes back there: the settings modals (the
 *  account's, a workspace's and a project's) and the workspace's full-screen Apps page. */
export function opensOverPage(to: string): boolean {
  return (
    to.startsWith(Path.Settings) ||
    Boolean(matchPath({ path: Path.OrgSettings, end: false }, to)) ||
    Boolean(matchPath({ path: Path.ProjectSettings, end: false }, to)) ||
    Boolean(matchPath({ path: Path.Apps }, to))
  )
}
