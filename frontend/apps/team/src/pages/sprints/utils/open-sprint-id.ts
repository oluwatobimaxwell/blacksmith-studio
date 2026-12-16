import { matchPath } from 'react-router-dom'
import { Path } from '@/router/paths'

/** The sprint an address is open on, its own page or one of its tasks; none elsewhere. */
export function openSprintId(pathname: string): string | undefined {
  return matchPath({ path: Path.SprintDetail, end: false }, pathname)?.params.sprintId
}
