import { describe, expect, it } from 'vitest'
import { readableOutput } from '../utils/readable-output'

describe('readableOutput', () => {
  it('should leave a command’s output as plain text', () => {
    expect(readableOutput('\u001b[32m3 passed\u001b[0m in 0.4s')).toBe('3 passed in 0.4s')
  })

  it('should show paths from the repository’s root', () => {
    expect(readableOutput('/workspace/.worktrees/job/tree/frontend/src/features/auth/hooks:')).toBe(
      'frontend/src/features/auth/hooks:',
    )
    expect(readableOutput('in /workspace/.worktrees/p1/t2/api/views.py')).toBe('in api/views.py')
    expect(readableOutput('Session cwd remains /workspace/.worktrees/job/tree; changes')).toBe(
      'Session cwd remains .; changes',
    )
  })

  it('should leave plain text as it was', () => {
    expect(readableOutput('ok')).toBe('ok')
  })

  it('should keep only what a redrawn line last said', () => {
    expect(readableOutput('Downloading 10%\rDownloading 55%\rDownloading 100%\ndone')).toBe('Downloading 100%\ndone')
  })

  it('should read Windows line endings as line endings', () => {
    expect(readableOutput('one\r\ntwo\r\n')).toBe('one\ntwo\n')
  })

  it('should keep a line’s last drawing while nothing has drawn over it yet', () => {
    expect(readableOutput('10%\r50%\r')).toBe('50%')
    expect(readableOutput('50%\r\r\nnext')).toBe('50%\nnext')
  })
})
