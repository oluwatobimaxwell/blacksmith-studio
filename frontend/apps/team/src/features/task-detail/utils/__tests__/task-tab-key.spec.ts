import { describe, expect, it } from 'vitest'
import { taskTabKey } from '../task-tab-key'

describe('taskTabKey', () => {
  it('should open the tab the focus names', () => {
    expect(taskTabKey('tests', false)).toBe('tests')
    expect(taskTabKey('lifecycle', true)).toBe('lifecycle')
  })

  it('should open Comments for a focus that is no tab, or Lifecycle off Flow', () => {
    expect(taskTabKey('description', true)).toBe('comments')
    expect(taskTabKey(null, true)).toBe('comments')
    expect(taskTabKey('lifecycle', false)).toBe('comments')
  })
})
