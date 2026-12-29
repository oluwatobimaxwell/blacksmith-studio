import { SetupStatusEnum, type Project } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { needsJoinCeremony } from '@/shared/utils'

/**
 * Where an open project sends someone before it will show them its
 * workspace, or null when they can come straight in.
 *
 * Every surface that links to a project links to the project itself
 * and lands here, rather than each deciding for itself where an
 * unfinished project resumes. A team meets no EM: joining and setup are
 * the whole ceremony.
 */
export function projectEntryRedirect(project: Project): Path | null {
  // Must precede the owner gate, or a member on a not-yet-set-up
  // project gets bounced into setup they cannot finish.
  if (needsJoinCeremony(project)) return Path.ProjectJoin

  if (project.setup_status === SetupStatusEnum.INCOMPLETE) {
    // A project with no repo has nothing to set up from. Only a direct
    // API call can make one now, so this is a backstop: the list is
    // where it can be deleted.
    return project.repo_full_name ? Path.ProjectSetup : Path.Projects
  }

  return null
}
