import { projectsAppsTokenCreate, type AppToken } from '@blacksmith/api'

/** A token for an app's screen to call Studio's API with, for the person using it in a project. */
export async function issueAppToken(projectId: string, installationId: string): Promise<AppToken> {
  const { data } = await projectsAppsTokenCreate({
    path: { project_id: projectId, installation_id: installationId },
    body: {},
    throwOnError: true,
  })
  return data
}
