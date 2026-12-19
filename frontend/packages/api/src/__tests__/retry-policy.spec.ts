import { describe, expect, it } from 'vitest'
import { shouldRetryQuery, shouldRetryUntilReached, untilReachedDelay } from '../retry-policy'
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

describe('shouldRetryUntilReached', () => {
  it('should keep retrying while the server cannot be reached', () => {
    expect(shouldRetryUntilReached(20, new TypeError('Failed to fetch'))).toBe(true)
    expect(shouldRetryUntilReached(20, withStatus({ detail: 'Bad gateway.' }, 502))).toBe(true)
  })

  it('should still never retry a refusal', () => {
    expect(shouldRetryUntilReached(0, withStatus({ detail: 'No.' }, 403))).toBe(false)
  })

  it('should wait longer each time, up to five seconds', () => {
    expect([0, 1, 2, 3, 10].map(untilReachedDelay)).toEqual([1000, 2000, 4000, 5000, 5000])
  })
})
