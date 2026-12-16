import { getStatusCode } from './api-error'

/** Answers no retry can change: the request itself is wrong or refused. */
const FINAL_STATUSES = new Set([400, 401, 403, 404, 405, 409, 422])

/** Every query's retry rule: up to twice for a network or server
 *  failure, never for a refusal, which would only hold the page up. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return !FINAL_STATUSES.has(getStatusCode(error)) && failureCount < 2
}
