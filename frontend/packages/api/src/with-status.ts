/**
 * The generated client throws the response body itself, so an error
 * from a 403 is just `{ detail: '…' }` and nothing downstream can tell
 * it was a 403. This puts the status back on it. Non-enumerable, so it
 * reads as `error.status` but never turns up as a field of the body
 * (`parseApiError` builds field errors from the body's keys).
 */
export function withStatus(error: unknown, status: number | undefined): unknown {
  if (!status || !error || typeof error !== 'object' || 'status' in error) return error
  Object.defineProperty(error, 'status', { value: status, enumerable: false })
  return error
}
