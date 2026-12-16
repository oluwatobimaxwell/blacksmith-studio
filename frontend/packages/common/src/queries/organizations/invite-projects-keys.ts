import { organizationsEnrollmentsListQueryKey, organizationsEnrollmentsProjectsListQueryKey } from '@blacksmith/api'

/** What reads again when an invite's projects change: its projects, and the roster that names its first one. */
export function inviteProjectsKeys(orgId: string, enrollmentId: string) {
  return [
    organizationsEnrollmentsProjectsListQueryKey({ path: { org_id: orgId, enrollment_id: enrollmentId } }),
    organizationsEnrollmentsListQueryKey({ path: { org_id: orgId } }),
  ]
}
