/**
 * Configures the generated SDK's client at module load:
 *  - baseUrl from `API_URL`
 *  - Authorization header sourced from the registered token provider
 *  - Django CSRF token forwarding for cookie-based session edge cases
 *
 * Imported for side effects from `index.ts`. SDK calls (e.g. `authMeRetrieve`)
 * automatically pick up this configured client.
 */

import { client } from './generated/client.gen'
import { getTokenProvider } from './token-provider'
import { installAutoRefresh } from './auto-refresh'
import { API_URL } from './api-url'
import { withStatus } from './with-status'

client.setConfig({ baseUrl: API_URL })

// Auth interceptor — defer to the registered provider for each request.
client.interceptors.request.use(async (request) => {
  const token = await getTokenProvider()()
  if (token) {
    request.headers.set('Authorization', `Bearer ${token}`)
  }
  return request
})

// CSRF interceptor — forward Django's cookie if present (no-op if absent).
client.interceptors.request.use((request) => {
  const csrfToken = document.cookie
    .split('; ')
    .find((row) => row.startsWith('csrftoken='))
    ?.split('=')[1]

  if (csrfToken) {
    request.headers.set('X-CSRFToken', csrfToken)
  }
  return request
})

// Error interceptor: the client throws the bare response body, so the
// status goes back on it. `useApiQuery` reads it to skip retrying a
// 401, 403 or 404, which no retry can change.
client.interceptors.error.use((error, response) => withStatus(error, response?.status))

// Response interceptor — rotate the access token on 401 and retry.
installAutoRefresh()
