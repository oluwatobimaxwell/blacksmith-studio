import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { parseApiError, type EnrollmentInvitePreview } from '@blacksmith/api'
import { AuthPath, useAuth, useRedirectAfterAuth } from '@blacksmith/auth'
import { useAcceptEnrollmentInvite, useEnrollmentInvitePreview } from '../../queries/enrollments'
import { isInApp, useWorkspaceApp } from '../../workspace-app'
import type { InviteVersion } from '../types'
import { inviteState, inviteView, TEAM_INVITE } from '../utils'

export interface EnrollmentInviteOptions {
  /** Where someone lands once they accept: the app knows its routes. */
  resolveDestination: (orgId: string | undefined, projectId: string | null | undefined) => Promise<string>
  /** What the page says for an invite, in an app with more kinds of workspace than a team's. */
  versionFor?: (invite: EnrollmentInvitePreview) => InviteVersion
}

/** The invite behind the link in the email, what it is for, who is
 *  looking at it, and the one thing they can do next. */
export function useEnrollmentInvite({ resolveDestination, versionFor }: EnrollmentInviteOptions) {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const { buildAuthTo } = useRedirectAfterAuth()
  const preview = useEnrollmentInvitePreview(token)
  const accept = useAcceptEnrollmentInvite()
  const [error, setError] = useState<string | null>(null)
  const invite = preview.data as EnrollmentInvitePreview | undefined
  const app = useWorkspaceApp()

  const onAccept = () => {
    if (!token) return
    setError(null)
    accept.mutate(
      { body: { token } },
      {
        onSuccess: (data) => {
          void resolveDestination(data?.organization, data?.invited_to_project).then((to) => navigate(to))
        },
        onError: (err) => setError(parseApiError(err).message),
      },
    )
  }

  const version = invite ? (versionFor?.(invite) ?? TEAM_INVITE) : null
  const view = invite ? inviteView(inviteState(invite), user?.email ?? null, invite.invited_email || null) : null
  const onSignUp = () => navigate(buildAuthTo(AuthPath.Register))
  const onSwitchAccount = () => logout.mutate(undefined, { onSuccess: () => navigate(buildAuthTo(AuthPath.Login)) })
  const primary =
    view === 'sign_in'
      ? { label: 'Create an account to accept', onClick: onSignUp }
      : view === 'wrong_account'
        ? { label: 'Switch account', onClick: onSwitchAccount }
        : { label: accept.isPending ? 'Joining…' : (version?.acceptLabel ?? 'Accept'), onClick: onAccept }

  return {
    /** The invite is to a workspace of the other app, where it is accepted instead. */
    elsewherePath: invite && !isInApp(app, invite.organization_kind) ? pathname : null,
    isLoading: Boolean(token) && preview.isPending,
    isMissing: !token || preview.isError || (!preview.isPending && !invite),
    invite,
    version,
    view,
    primary,
    userEmail: user?.email ?? null,
    error,
    isAccepting: accept.isPending,
    onSignIn: () => navigate(buildAuthTo(AuthPath.Login)),
    onLeave: () => navigate('/'),
  }
}
