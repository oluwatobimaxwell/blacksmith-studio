import type { Deployment } from '@blacksmith/api'
import { shortSha } from '../previews/utils/short-sha'
import type { LogSource } from './log-snippet'

const TITLES = { build: 'Build log', runtime: 'Running logs' } as const

/** Where one of a deploy's logs comes from: its build log, or what its services print while it runs, on the
 *  environment named, where it is known. */
export function deployLogSource(
  kind: keyof typeof TITLES,
  deployment: Pick<Deployment, 'id' | 'commit_sha' | 'branch'>,
  environmentName = '',
): LogSource {
  const of = [
    `deploy ${shortSha(deployment.commit_sha) || deployment.id.slice(0, 8)}`,
    deployment.branch && `of ${deployment.branch}`,
    environmentName && `on ${environmentName}`,
  ]
  return {
    key: `${kind}:${deployment.id}`,
    title: TITLES[kind],
    where: of.filter(Boolean).join(' '),
    ids: [`deployment ${deployment.id}`, environmentName && `environment ${environmentName}`]
      .filter(Boolean)
      .join(', '),
  }
}
