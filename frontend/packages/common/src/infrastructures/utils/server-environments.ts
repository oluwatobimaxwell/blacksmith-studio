import type { DeployTarget, InfrastructureTarget } from '@blacksmith/api'
import type { PreviewStatus } from '../../previews/utils/preview-statuses'
import { servedStatus } from '../../environments/utils/environment-health'

/** An environment that runs on a server: its name and project, and for this project's own, how it stands and its
 *  page. */
export interface ServerEnvironment {
  id: string
  name: string
  project: string
  status: PreviewStatus | null
  href: string | null
}

const KIND_NAME: Record<string, string> = {
  production: 'Production',
  staging: 'Staging',
  feature: 'Feature environments',
}

/** The environments deploying to an infrastructure, this project's first, with how each stands and its page; another
 *  project's by name only, as how it stands is that project's to read. */
export function serverEnvironments(
  targets: readonly InfrastructureTarget[],
  own: readonly DeployTarget[],
  projectId: string,
  hrefOf: (environmentId: string) => string,
): ServerEnvironment[] {
  return targets
    .map((target) => {
      const environment = target.project === projectId ? own.find((each) => each.id === target.id) : undefined
      return {
        id: target.id,
        name: environment?.name ?? KIND_NAME[target.kind] ?? target.kind,
        project: target.project_name,
        status: environment ? servedStatus(environment) : null,
        href: environment ? hrefOf(environment.id) : null,
      }
    })
    .sort((a, b) => Number(!!b.href) - Number(!!a.href))
}
