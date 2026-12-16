import { authMeRetrieveQueryKey, organizationsEnrollmentsAcceptCreateMutation, useApiMutation } from '@blacksmith/api'

/**
 * Claims an enrollment by token. On success the caller is registered
 * against the academy as an active enrollment — the apprentice can
 * keep working in their own user app, the org just sees their
 * standup summaries now.
 *
 * `/me` gets invalidated (and awaited) so the freshly-added
 * `apprentice_enrollments` entry is on the client before the caller
 * navigates. Otherwise the WorkspaceRootRedirect that fires right
 * after accept races the refetch and can't resolve the new
 * workspace — the user lands somewhere unexpected.
 */
export function useAcceptEnrollmentInvite() {
  return useApiMutation({
    ...organizationsEnrollmentsAcceptCreateMutation(),
    invalidateKeys: [authMeRetrieveQueryKey()],
  })
}
