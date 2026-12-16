import type { ReactElement } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Auth } from './components/auth'
import { AuthPath } from './paths'
import type { SignedUpHandler } from './types'
import LoginPage, { type LoginPageProps } from './pages/login-page'
import RegisterPage, { type RegisterPageProps } from './pages/register-page'
import ForgotPasswordPage, { type ForgotPasswordPageProps } from './pages/forgot-password-page'
import ResetPasswordPage, { type ResetPasswordPageProps } from './pages/reset-password-page'
import ChangePasswordPage from './pages/change-password-page'

/**
 * Per-page prop overrides — host apps drop in their own title /
 * subtitle copy here. `allowSignUp` on the login page is set from
 * the top-level option (not here) so the route mounting and the
 * footer toggle stay aligned.
 */
export interface AuthPagesOptions {
  login?: Omit<LoginPageProps, 'allowSignUp'>
  register?: RegisterPageProps
  forgotPassword?: ForgotPasswordPageProps
  resetPassword?: ResetPasswordPageProps
}

export interface CreateAuthRoutesOptions {
  /** App identifier — reserved for branding decisions inside auth pages. */
  app: string
  /** Whether to expose the /register route. Default: true. */
  allowSignUp?: boolean
  /** App paths that don't require authentication (e.g. `['/']` for home). */
  extraAnonymousRoutes?: ReadonlyArray<string>
  /** Optional layout wrapping the public auth pages. Must render `<Outlet />`. */
  authLayout?: ReactElement
  /**
   * Rendered in place of the tree when a route below throws and no
   * closer route handles it.
   *
   * It belongs at the root because the failure this catches most often
   * is not a page's fault: a tab left open across a deploy holds code
   * that refers to files the deploy replaced, and the first route it
   * has to fetch fails to load. That can happen under any route, so a
   * boundary that only some routes have is a boundary that sometimes
   * leaves the reader looking at the router's own stack trace.
   */
  errorElement?: ReactElement
  /** Where to send authenticated users away from /login etc. Default: '/'. */
  postLoginRedirect?: string
  /** Per-page prop overrides — see `AuthPagesOptions`. */
  pages?: AuthPagesOptions
  /** Called once a new account finishes registering, before the
   *  redirect — from the register form, or from the Google button on
   *  either auth page when it silently created the account. This
   *  package owns no analytics vendor — a host app wires this to
   *  whatever it tracks conversions with. */
  onSignedUp?: SignedUpHandler
}

/**
 * Build the app's full route tree. The `<Auth>` wrapper at the root handles
 * implicit guarding via path matching — any path not in the auth pages
 * themselves or in `extraAnonymousRoutes` requires authentication.
 *
 * @example
 *   createAuthRoutes(
 *     { app: 'user', allowSignUp: true, extraAnonymousRoutes: ['/'], authLayout: <AuthLayout /> },
 *     [
 *       { element: <MainLayout />, children: [...homeRoutes, ...dashboardRoutes] },
 *       { path: '*', element: <NotFoundPage /> },
 *     ],
 *   )
 */
export function createAuthRoutes(options: CreateAuthRoutesOptions, appRoutes: RouteObject[]): RouteObject[] {
  const {
    app,
    allowSignUp = true,
    extraAnonymousRoutes,
    authLayout,
    errorElement,
    postLoginRedirect,
    pages,
    onSignedUp,
  } = options

  const publicAuthRoutes: RouteObject[] = [
    {
      path: AuthPath.Login,
      element: <LoginPage allowSignUp={allowSignUp} onSignedUp={onSignedUp} {...pages?.login} />,
    },
    ...(allowSignUp
      ? [
          {
            path: AuthPath.Register,
            element: <RegisterPage onSignedUp={onSignedUp} {...pages?.register} />,
          },
        ]
      : []),
    {
      path: AuthPath.ForgotPassword,
      element: <ForgotPasswordPage {...pages?.forgotPassword} />,
    },
    {
      path: AuthPath.ResetPassword,
      element: <ResetPasswordPage {...pages?.resetPassword} />,
    },
  ]

  const wrappedAuthRoutes: RouteObject[] = authLayout
    ? [{ element: authLayout, children: publicAuthRoutes }]
    : publicAuthRoutes

  return [
    {
      errorElement,
      element: <Auth app={app} extraAnonymousRoutes={extraAnonymousRoutes} postLoginRedirect={postLoginRedirect} />,
      children: [
        ...wrappedAuthRoutes,
        // Authenticated-only auth page — guarded implicitly by <Auth>.
        { path: AuthPath.ChangePassword, element: <ChangePasswordPage /> },
        ...appRoutes,
      ],
    },
  ]
}
