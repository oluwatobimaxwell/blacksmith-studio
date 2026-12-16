import { projectsSecurityFindingsListQueryKey, projectsSecurityRetrieveQueryKey } from '@blacksmith/api'

/** The project's findings in every status. */
export function findingsKey(projectId: string) {
  return projectsSecurityFindingsListQueryKey({ path: { project_id: projectId } })
}

/** The project's overview, whose counts move when a finding's status does. */
export function overviewKey(projectId: string) {
  return projectsSecurityRetrieveQueryKey({ path: { project_id: projectId } })
}
