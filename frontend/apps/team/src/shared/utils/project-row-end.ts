import pluralize from 'pluralize'
import type { WorkProject } from '@blacksmith/api'
import { ENVIRONMENT_STANDINGS, environmentStanding } from './environment-standing'
import { pullRequestTotal } from './pull-request-look'

/** The one thing a project's row says at its end, when there is one: its worst environment while one is down or needs
 *  a look, "Production: Down", otherwise its open pull requests; nothing for a project that is fine and quiet. */
export function projectRowEnd(project: Pick<WorkProject, 'environments' | 'pull_requests'>): {
  text: string
  color: string
} | null {
  const worst = project.environments
    .map((environment) => ({ environment, reading: environmentStanding(environment) }))
    .filter(({ reading }) => reading.standing === 'down' || reading.standing === 'attention')
    .sort(
      (a, b) => ENVIRONMENT_STANDINGS.indexOf(a.reading.standing) - ENVIRONMENT_STANDINGS.indexOf(b.reading.standing),
    )[0]
  if (worst)
    return {
      text: `${worst.environment.name}: ${worst.reading.label}`,
      color: worst.reading.standing === 'down' ? 'danger' : 'warning',
    }
  const open = pullRequestTotal(project.pull_requests)
  return open > 0 ? { text: pluralize('open pull request', open, true), color: 'ink.muted' } : null
}
