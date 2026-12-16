import pluralize from 'pluralize'
import type { DeployTarget } from '@blacksmith/api'
import { environmentHealth } from '@blacksmith/common/environments'
import { shortSha } from '@blacksmith/common/previews'

/** The project's environments in a heading and a line: how many are down, or that all run, then what each serves. */
export function environmentsSummary(environments: DeployTarget[]): { title: string; line: string } {
  const down = environments.filter((environment) => environmentHealth(environment).status.dot === 'danger').length
  const title =
    environments.length === 0
      ? 'No environments yet'
      : down
        ? `${down} of ${pluralize('environment', environments.length, true)} down`
        : `${environments.length === 1 ? 'Its environment' : `All ${environments.length} environments`} running`
  const line = environments
    .map(
      (environment) =>
        `${environment.name} serves ${environment.live ? shortSha(environment.live.commit_sha) : 'nothing yet'}`,
    )
    .join(' · ')
  return { title, line }
}
