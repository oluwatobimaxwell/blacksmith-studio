import { parseApiError } from '@blacksmith/api'
import type { AuthError } from '../../types'

/** What Studio's server said when it turned a sign-in step down. */
export function apiAuthError(error: unknown): AuthError {
  const parsed = parseApiError(error)
  return { code: `auth/${parsed.status || 'error'}`, message: parsed.message }
}
