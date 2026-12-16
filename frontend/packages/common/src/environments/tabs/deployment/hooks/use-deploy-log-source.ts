import { useContext } from 'react'
import type { Deployment } from '@blacksmith/api'
import { deployLogSource } from '../../../../log-snippet/deploy-log-source'
import type { LogSource } from '../../../../log-snippet/log-snippet'
import { InfrastructuresScopeContext } from '../../../../infrastructures/utils/infrastructures-scope-context'
import { environmentPlace } from '../../../../infrastructures/utils/environment-sections'
import { deploymentEnvironment } from '../utils/deployment-environment'

type DeployFacts = Pick<Deployment, 'id' | 'commit_sha' | 'branch'>

/** Where one of a deploy's logs comes from, for lines picked from it: the deploy as given, or as its environment
 *  lists it, on the environment by its name where Infrastructures has it open or lists it; by the deploy's id alone otherwise. None
 *  before there is a deploy. */
export function useDeployLogSource(
  kind: 'build' | 'runtime',
  deploymentId: string,
  deployment?: DeployFacts | null,
): LogSource | undefined {
  const section = useContext(InfrastructuresScopeContext)
  if (!deploymentId) return undefined
  const openOn = section ? environmentPlace(section.place.pathname, section.hrefs.section).environmentId : ''
  const found = deploymentEnvironment(section?.environments ?? [], deploymentId, openOn)
  const facts = deployment ?? found.deployment ?? { id: deploymentId, commit_sha: '', branch: '' }
  return deployLogSource(kind, facts, found.environment?.name)
}
