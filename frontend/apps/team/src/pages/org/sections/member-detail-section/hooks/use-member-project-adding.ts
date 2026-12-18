import type { Enrollment, MemberProject } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useToast } from '@blacksmith/ui-kit'
import { useAddInviteProject } from '@/api/hooks/organizations'
import { useProjects } from '@/api/hooks/projects'
import { useAddMemberToProject } from '@/api/hooks/project-members'
import { isPendingInvite } from '../utils/is-pending-invite'
import { projectsToAdd } from '../utils/projects-to-add'

/** How many projects one read brings, enough for a workspace's whole list. */
const PROJECTS_PAGE_SIZE = 200

/** The workspace's projects the member is not on yet, and putting them on one: at once for a member, or on accepting
 *  for someone whose invite still stands. */
export function useMemberProjectAdding(orgId: string, member: Enrollment | null, theirs: readonly MemberProject[]) {
  const toast = useToast()
  const failed = useFailureToast()
  const isInvited = isPendingInvite(member)
  const userId = member?.user
  const projects = useProjects(undefined, { pageSize: PROJECTS_PAGE_SIZE, workspaceId: orgId })
  const toProject = useAddMemberToProject(orgId, userId)
  const toInvite = useAddInviteProject(orgId, member?.id ?? '')

  return {
    canAdd: isInvited || Boolean(userId),
    offered: projectsToAdd(projects.data?.results ?? [], theirs),
    isAdding: toProject.isPending || toInvite.isPending,
    addTo: (project: { id: string; name: string }) => {
      const done = {
        onSuccess: () => toast({ intent: 'success', title: `Added to ${project.name}` }),
        onError: failed("Couldn't add them to the project"),
      }
      if (isInvited && member) {
        toInvite.mutate({ path: { org_id: orgId, enrollment_id: member.id }, body: { project_id: project.id } }, done)
      } else if (userId) {
        toProject.mutate({ path: { id: project.id }, body: { user_id: userId } }, done)
      }
    },
  }
}

export type MemberProjectAdding = ReturnType<typeof useMemberProjectAdding>
