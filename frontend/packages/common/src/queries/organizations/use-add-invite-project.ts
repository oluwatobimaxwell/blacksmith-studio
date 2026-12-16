import { organizationsEnrollmentsProjectsCreateMutation, useApiMutation } from '@blacksmith/api'
import { inviteProjectsKeys } from './invite-projects-keys'

/** Has a standing invite put its invitee on one more project when they accept it. */
export function useAddInviteProject(orgId: string, enrollmentId: string) {
  return useApiMutation({
    ...organizationsEnrollmentsProjectsCreateMutation(),
    invalidateKeys: inviteProjectsKeys(orgId, enrollmentId),
  })
}
