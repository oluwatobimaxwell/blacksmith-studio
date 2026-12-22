import type { Deployment } from '@blacksmith/api'
import { formatRelativeTime } from '../../utils/format-relative-time'
import { lowerFirst } from '../../utils/lower-first'
import { deploymentSource } from './deployment-source'

/** A deploy at a glance, as a list or a page's head shows it: when and who, "2 hours ago · by Ada". Its commit, branch
 *  and how long it took are on its own page. `withWhen` false leaves out when, for a list already grouped by day, and the line
 *  starts with who: "By Ada". */
export function deploymentGlance(deployment: Deployment, withWhen = true): string {
  const source = deploymentSource(deployment)
  const when = withWhen ? formatRelativeTime(deployment.created_at) : ''
  return when ? `${when} · ${lowerFirst(source)}` : source
}
