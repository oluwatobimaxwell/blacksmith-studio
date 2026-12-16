import { describe, expect, it } from 'vitest'
import { isMessageWaiting } from '../utils/is-message-waiting'
import { message } from '../../__tests__/fixtures'

describe('isMessageWaiting', () => {
  it('should wait until a turn reads it', () => {
    expect(isMessageWaiting(message('m', '2026-09-26T10:00:00Z'))).toBe(true)
  })

  it('should not wait once a turn has read it', () => {
    expect(isMessageWaiting(message('m', '2026-09-26T10:00:00Z', { delivered_at: '2026-09-26T10:00:05Z' }))).toBe(false)
  })
})
