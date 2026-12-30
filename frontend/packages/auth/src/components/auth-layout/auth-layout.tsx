import { Outlet } from 'react-router-dom'
import { AuthFrame } from './auth-frame'
import { SHOWCASE_SLIDES, ShowcasePanel } from './showcase-panel'

/**
 * Shared auth-page chrome. Apps consume it via
 * `createAuthRoutes({ authLayout: <AuthLayout /> }, ...)`.
 */
export function AuthLayout() {
  return (
    <AuthFrame picture={<ShowcasePanel slides={SHOWCASE_SLIDES} />}>
      <Outlet />
    </AuthFrame>
  )
}
