import type { Deployment, Environment } from '@blacksmith/api'
import { replaceById } from '../../utils/replace-by-id'

/** A list of deploys with one as it stands now, in its place; null when the list does not hold it, or it just ended,
 *  as then what the list says around it (its newest, what is served) is read again. */
export function withDeployment<T extends Pick<Deployment, 'id' | 'state'>>(
  list: readonly T[] | undefined,
  deployment: T,
): T[] | null {
  const held = list?.find((each) => each.id === deployment.id)
  if (held?.state === 'running' && deployment.state !== 'running') return null
  return held ? replaceById(list, { ...held, ...deployment }) : null
}

/** The environments with the newest deploy of one changed in place, by the same rule. */
export function withLatestDeployment<T extends Pick<Environment, 'latest'>>(
  environments: readonly T[],
  deployment: Deployment,
): T[] | null {
  const latest = withDeployment(
    environments.flatMap((each) => (each.latest ? [each.latest] : [])),
    deployment,
  )
  if (!latest) return null
  return environments.map((each) => ({
    ...each,
    latest: latest.find((one) => one.id === each.latest?.id) ?? each.latest,
  }))
}
