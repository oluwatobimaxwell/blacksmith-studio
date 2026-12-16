import { describe, expect, it } from 'vitest'
import { PREVIEW_TASK_LOCK, TASK_LOCK } from '../lock-words'
import { taskLockWords } from '../task-lock-words'

describe('taskLockWords', () => {
  it('should say a task in the sprint at its kickoff opens after the kickoff', () => {
    expect(taskLockWords({ is_preview: true })).toBe(PREVIEW_TASK_LOCK)
  })

  it('should say any other locked task opens once the work before it is done', () => {
    expect(taskLockWords({ is_preview: false })).toBe(TASK_LOCK)
  })
})
