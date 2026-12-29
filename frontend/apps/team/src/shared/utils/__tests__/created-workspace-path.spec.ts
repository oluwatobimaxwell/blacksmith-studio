import { describe, expect, it } from 'vitest'
import { createdWorkspacePath } from '../created-workspace-path'

describe('createdWorkspacePath', () => {
  it('should open a new team workspace on its overview, never on plans', () => {
    expect(createdWorkspacePath({ id: 'ws-1', kind: 'team', needsPlan: true })).toBe('/ws-1')
  })
})
