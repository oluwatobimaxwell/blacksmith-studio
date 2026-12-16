import {
  organizationsEnrollmentsInviteCreateMutation,
  organizationsEnrollmentsListQueryKey,
  projectsMembersCandidatesListQueryKey,
  projectsMembersListQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * The workspace invite, sent for one project: the same endpoint and
 * permissions the org Members surface uses, plus `project_id`, so the
 * invitee lands on the project the moment they accept — or right away,
 * when they were already on the workspace (the roster keys are
 * invalidated for that case).
 */
export function useInviteProjectMember(workspaceId: string, projectId: string) {
  return useApiMutation({
    ...organizationsEnrollmentsInviteCreateMutation(),
    invalidateKeys: [
      organizationsEnrollmentsListQueryKey({ path: { org_id: workspaceId } }),
      projectsMembersListQueryKey({ path: { id: projectId } }),
      projectsMembersCandidatesListQueryKey({ path: { id: projectId } }),
    ],
  })
}
