import { useCallback } from 'react'
import { createSearchParams, useLocation, useSearchParams } from 'react-router-dom'
import { REDIRECT_PARAM, sanitizeRedirectPath } from './sanitize'

type To = { pathname: string; search?: string }

/**
 * React Router-idiomatic helpers for the post-login redirect flow.
 *
 * - `returnPath` is the current path+search (validated), suitable to attach
 *   as a `redirectTo` query param when navigating into the auth flow.
 * - `postAuthRedirect` is the validated value of the `redirectTo` query param
 *   on the current URL (or undefined if absent / unsafe).
 * - `buildAuthTo(authPath)` returns a `To` pointing to `authPath` with the
 *   current path attached as `redirectTo` — pass straight to `<Link to>` or
 *   `navigate()`.
 */
export function useRedirectAfterAuth() {
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const returnPath = sanitizeRedirectPath(location.pathname + location.search)
  const postAuthRedirect = sanitizeRedirectPath(searchParams.get(REDIRECT_PARAM))

  const buildAuthTo = useCallback(
    (authPath: string): To => {
      if (!returnPath) return { pathname: authPath }
      return {
        pathname: authPath,
        search: createSearchParams({ [REDIRECT_PARAM]: returnPath }).toString(),
      }
    },
    [returnPath],
  )

  return { returnPath, postAuthRedirect, buildAuthTo }
}
