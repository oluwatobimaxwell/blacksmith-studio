import { describe, expect, it } from 'vitest'
import type { TaskPrFile } from '@blacksmith/api'
import { asGitHunk } from '../as-git-hunk'

function file(status: string): TaskPrFile {
  return { path: 'api/views.py', status, patch: '@@ -1 +1 @@\n-a\n+b' } as TaskPrFile
}

describe('asGitHunk', () => {
  it('should name both sides of a changed file', () => {
    expect(asGitHunk(file('modified'))).toMatch(/^--- a\/api\/views\.py\n\+\+\+ b\/api\/views\.py\n@@/)
  })

  it('should give a new file no old side', () => {
    expect(asGitHunk(file('added'))).toMatch(/^--- \/dev\/null\n/)
  })

  it('should give a deleted file no new side', () => {
    expect(asGitHunk(file('removed'))).toMatch(/\n\+\+\+ \/dev\/null\n/)
  })
})
