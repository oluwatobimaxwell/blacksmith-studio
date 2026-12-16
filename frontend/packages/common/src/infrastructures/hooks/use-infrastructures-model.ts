import { useDeploySetup, useProjectEnvironments } from '../../queries/deployments'

/** Where the section's pages are. */
export interface InfrastructuresHrefs {
  /** The section itself, which opens its first environment. */
  section: string
  /** One environment's page in the section. */
  environment: (id: string) => string
}

/** The project's Infrastructures, read: the environments its people made, oldest first, each a page, and the project's
 *  own deploy settings, which each environment's override. What a reader of the section needs, without adding. */
export function useInfrastructuresModel(projectId: string, hrefs: InfrastructuresHrefs) {
  const environments = useProjectEnvironments(projectId)
  const setup = useDeploySetup(projectId).data
  return {
    projectId,
    environments: environments.data ?? [],
    /** The project's deploy settings: its Compose file and web services, each environment's defaults. */
    setup,
    /** Whether the reader manages the project: stops, redeploys and opens terminals. */
    canManage: !!setup?.can_manage,
    isLoading: environments.isPending,
    hrefs,
  }
}
