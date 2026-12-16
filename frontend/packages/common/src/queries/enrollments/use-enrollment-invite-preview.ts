import { organizationsEnrollmentsInviteRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * Public read of an enrollment invite by token — powers the accept
 * page's consent screen. The endpoint is anonymous-allowed so a
 * fresh invitee sees the inviting organisation before signing in.
 */
export function useEnrollmentInvitePreview(token: string | undefined) {
  return useApiQuery({
    ...organizationsEnrollmentsInviteRetrieveOptions({
      path: { token: token ?? '' },
    }),
    enabled: Boolean(token),
    // Token previews don't change while the page is mounted; a
    // 404 also isn't going to resolve on retry.
    refetchInterval: false,
    retry: false,
  })
}
