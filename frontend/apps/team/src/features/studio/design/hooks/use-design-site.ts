import { useTestEnvironment } from '@/api/hooks/projects'
import { useCurrentProject } from '@/shared/hooks'
import { branchEnvironmentOf } from '@blacksmith/common/environments'
import { useEnvironments } from '@blacksmith/common/queries/deployments'
import { branchSiteOf, designSite } from '../utils/design-sites'
import { type StudioBranch } from '../../utils/studio-branch'

/** The site the Design page shows for this work: its branch's own feature environment once it serves on the web, and
 *  until then, for work other than a ticket, the project's test environment; and whether the branch's deploy failed. */
export function useDesignSite(work: StudioBranch) {
  const { project } = useCurrentProject()
  const isTicket = work.target.kind === 'task'
  const environments = useEnvironments(work.branch ? project?.id : undefined)
  const branch = branchSiteOf(branchEnvironmentOf(environments.data, work.branch))
  // Checking the test environment asks its site from the server: needless once the branch serves its own.
  const staging = useTestEnvironment(isTicket || branch.url ? undefined : project?.id)
  return {
    isTicket,
    isLoading: (!!work.branch && environments.isLoading) || (!isTicket && staging.isLoading),
    isFailed: branch.isFailed,
    site: designSite(isTicket, branch.url, staging.environment),
  }
}
