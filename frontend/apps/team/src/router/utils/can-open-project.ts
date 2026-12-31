import type { Project } from '@blacksmith/api'
import { projectEntryRedirect } from './project-entry-redirect'

/** Whether a project opens in the studio's frame: past its gates and not archived. */
export function canOpenProject(project: Project): boolean {
  return !projectEntryRedirect(project) && project.status !== 'archived'
}
