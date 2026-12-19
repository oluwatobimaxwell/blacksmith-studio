import { getStatusCode } from './api-error'

/** Answers no retry can change: the request itself is wrong or refused. */
const FINAL_STATUSES = new Set([400, 401, 403, 404, 405, 409, 422])

/** Every query's retry rule: up to twice for a network or server
 *  failure, never for a refusal, which would only hold the page up. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return !FINAL_STATUSES.has(getStatusCode(error)) && failureCount < 2
}

/** The rule for what the app cannot start without, such as the instance it signs in to: a network or server failure
 *  is waited out however long it lasts, since a restart ends; a refusal still ends it. */
export function shouldRetryUntilReached(_failureCount: number, error: unknown): boolean {
  return !FINAL_STATUSES.has(getStatusCode(error))
}

/** Waits between those tries: doubling from a second, never more than five. */
export function untilReachedDelay(failureCount: number): number {
  return Math.min(1000 * 2 ** failureCount, 5000)
}
