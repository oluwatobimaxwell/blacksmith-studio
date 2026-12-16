import { githubProjectInstallUrlRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** Where to install the GitHub App for a project, as the backend builds it
 *  from this deployment's App. Blank until it loads, or when no App is
 *  configured. Never built here: an App named in the client is how
 *  production installs came back to another deployment's Setup URL. */
export function useProjectInstallUrl(projectId: string | undefined): string {
  const query = useApiQuery({
    ...githubProjectInstallUrlRetrieveOptions({ path: { project_id: projectId ?? '' } }),
    enabled: Boolean(projectId),
  })
  return query.data?.install_url ?? ''
}
