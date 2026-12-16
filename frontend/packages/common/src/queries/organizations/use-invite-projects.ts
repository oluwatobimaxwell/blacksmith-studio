import { organizationsEnrollmentsProjectsListOptions, useApiQuery } from '@blacksmith/api'

/** The projects a standing invite puts its invitee on when they accept it. Read only while the invite stands. */
export function useInviteProjects(orgId: string | undefined, enrollmentId: string | undefined, isPending: boolean) {
  return useApiQuery({
    ...organizationsEnrollmentsProjectsListOptions({
      path: { org_id: orgId ?? '', enrollment_id: enrollmentId ?? '' },
    }),
    enabled: Boolean(orgId && enrollmentId && isPending),
  })
}
