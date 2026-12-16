import { Suspense } from 'react'
import { Navigate, Outlet, matchPath, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/use-auth'
import { AuthPath } from '../../paths'
import { useRedirectAfterAuth } from '../../redirect'
import { AuthLoadingScreen } from '../auth-loading-screen'
import { AuthSkeleton } from '../auth-skeleton'
import { isPublicAuthPage } from './utils/is-public-auth-page'

export interface AuthProps {
  /** App identifier — reserved for downstream branding inside auth pages. */
  app?: string
  /**
   * Paths in the consuming app that don't require authentication
   * (e.g. ['/'] to leave the home page anonymous). Matched against the
   * current location with React Router's `matchPath`.
   */
  extraAnonymousRoutes?: ReadonlyArray<string>
  /** Where to send authenticated users hitting public auth pages
   *  when they didn't arrive with a `?redirectTo=…` (default: '/'). */
  postLoginRedirect?: string
}

/**
 * Root wrapper produced by `createAuthRoutes`. Implicitly guards every
 * non-anonymous route — unauthenticated visits to a guarded path are sent
 * to /login with the current path attached as `?redirectTo=…`; authenticated
 * visits to a public auth page (login, register, forgot, reset) are sent
 * either to that `redirectTo` if present and safe, or to `postLoginRedirect`.
 */
export function Auth({ extraAnonymousRoutes = [], postLoginRedirect = '/' }: AuthProps) {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  const { postAuthRedirect, buildAuthTo } = useRedirectAfterAuth()

  const onAuthPage = isPublicAuthPage(location.pathname)
  // The wait looks like the page it is for: a sign-in page's own frame
  // on the sign-in pages, the app's everywhere else.
  const loading = onAuthPage ? <AuthSkeleton /> : <AuthLoadingScreen />

  // A sign-in page shows its form at once: almost everyone on one is
  // signed out, and the rare person who turns out to be signed in is
  // sent on as soon as that is known. Anywhere else waits to know.
  if (isLoading && !onAuthPage) return loading
  const isExtraAnonymous = extraAnonymousRoutes.some((p) => matchPath({ path: p, end: true }, location.pathname))
  const isAnonymous = onAuthPage || isExtraAnonymous

  // Authenticated user on a public auth page → honour redirectTo if present,
  // else fall back to postLoginRedirect.
  if (isAuthenticated && onAuthPage) {
    return <Navigate to={postAuthRedirect ?? postLoginRedirect} replace />
  }

  // Unauthenticated user on a guarded page → bounce to login with return URL.
  if (!isAuthenticated && !isAnonymous) {
    return <Navigate to={buildAuthTo(AuthPath.Login)} replace />
  }

  // Top-level routes load lazily and have no layout of their own to
  // hold a boundary, so a cold load of one would otherwise render nothing.
  return (
    <Suspense fallback={loading}>
      <Outlet />
    </Suspense>
  )
}
