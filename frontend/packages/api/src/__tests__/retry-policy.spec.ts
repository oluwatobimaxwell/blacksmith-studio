import { describe, expect, it } from 'vitest'
import { shouldRetryQuery } from '../retry-policy'
import { withStatus } from '../with-status'

describe('shouldRetryQuery', () => {
  it('should never retry a refusal', () => {
    expect(shouldRetryQuery(0, withStatus({ detail: 'No.' }, 403))).toBe(false)
    expect(shouldRetryQuery(0, withStatus({ detail: 'Gone.' }, 404))).toBe(false)
  })

  it('should retry a server failure twice', () => {
    const error = withStatus({ detail: 'Oops.' }, 502)

    expect(shouldRetryQuery(0, error)).toBe(true)
    expect(shouldRetryQuery(1, error)).toBe(true)
    expect(shouldRetryQuery(2, error)).toBe(false)
  })
})
