import { describe, expect, it } from 'vitest'
import { bucketPrefix, formatBucketLabel } from '../format-bucket'

describe('formatBucketLabel', () => {
  it('should label days and weeks by day and months by month', () => {
    expect(formatBucketLabel('2026-08-05', 'day')).toMatch(/Aug.*5/)
    expect(formatBucketLabel('2026-08-03', 'week')).toMatch(/Aug.*3/)
    expect(formatBucketLabel('2026-08-01', 'month')).toMatch(/Aug.*2026/)
  })

  it('should hand back an unreadable bucket as is', () => {
    expect(formatBucketLabel('nope', 'day')).toBe('nope')
  })

  it('should prefix only weekly buckets', () => {
    expect(bucketPrefix('week')).toBe('Week of ')
    expect(bucketPrefix('day')).toBe('')
    expect(bucketPrefix('month')).toBe('')
  })
})
