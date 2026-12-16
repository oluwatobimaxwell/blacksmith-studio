import { matchPath } from 'react-router-dom'
import { AuthPath } from '../../../paths'

const PUBLIC_AUTH_PATHS = [AuthPath.Login, AuthPath.Register, AuthPath.ForgotPassword, AuthPath.ResetPassword] as const

/** The sign-in pages anyone may open: login, register, forgot, reset. */
export function isPublicAuthPage(pathname: string): boolean {
  return PUBLIC_AUTH_PATHS.some((p) => matchPath({ path: p, end: true }, pathname))
}
