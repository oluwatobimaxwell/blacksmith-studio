import { organizationsEnrollmentsProjectsDestroyMutation, useApiMutation } from '@blacksmith/api'
import { inviteProjectsKeys } from './invite-projects-keys'

/** Has a standing invite no longer put its invitee on a project. */
export function useRemoveInviteProject(orgId: string, enrollmentId: string) {
  return useApiMutation({
    ...organizationsEnrollmentsProjectsDestroyMutation(),
    invalidateKeys: inviteProjectsKeys(orgId, enrollmentId),
  })
}
