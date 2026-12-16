import { SetupStatusEnum, type Project } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { getMyMembership } from '@/shared/utils'

/**
 * True while an assigned member still owes this project its join
 * ceremony. Exported so the dashboard's "joinable" bucket and the
 * redirect below cannot disagree about who is mid-join.
 */
export function needsJoinCeremony(project: Project): boolean {
  const membership = getMyMembership(project)
  return !!membership && !membership.is_owner && !membership.onboarding_completed_at
}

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
