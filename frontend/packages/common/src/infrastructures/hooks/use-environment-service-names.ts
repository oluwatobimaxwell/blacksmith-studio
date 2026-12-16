import { useMemo } from 'react'
import type { DeploySetup, DeployTarget } from '@blacksmith/api'
import { useComposeServices } from '../../queries/deployments'
import { useProjectBranches } from '../../queries/projects'
import { defaultBranchName } from '../utils/default-branch-name'

const NONE: never[] = []

/** The services of the Compose file an environment deploys, as saved: its own file or the project's, read on its
 *  branch or the repository's default one. */
export function useEnvironmentServiceNames(
  projectId: string,
  setup: DeploySetup | undefined,
  environment: DeployTarget | null,
): string[] {
  const branches = useProjectBranches(projectId)
  const branch = environment?.branch || defaultBranchName(branches.data)
  const services = useComposeServices(
    projectId,
    environment?.overrides?.compose_file || setup?.compose_file || '',
    branch,
  )
  return useMemo(() => services.data?.map((each) => each.name) ?? NONE, [services.data])
}
