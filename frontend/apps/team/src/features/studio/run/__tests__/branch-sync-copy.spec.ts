import { describe, expect, it } from 'vitest'
import type { BranchState, BranchSync } from '@blacksmith/api'
import { branchSyncCopy } from '../utils/branch-sync-copy'

function read(state: Partial<BranchState> | null, over: Partial<BranchSync> = {}): BranchSync {
  return {
    task_id: 't',
    session_id: null,
    sandbox_id: 's',
    branch: 'atl-7',
    checked_at: '2026-11-16T10:00:00Z',
    error: '',
    state: state && {
      head: 'abc',
      uncommitted: 0,
      ahead: 0,
      behind: 0,
      on_github: true,
      fetched: true,
      on_branch: true,
      ...state,
    },
    ...over,
  }
}

describe('branchSyncCopy', () => {
  it("should say nothing without a machine, before it is read, or off the ticket's branch", () => {
    expect(branchSyncCopy(null)).toBeNull()
    expect(branchSyncCopy(read({}, { sandbox_id: null }))).toBeNull()
    expect(branchSyncCopy(read(null))).toBeNull()
    expect(branchSyncCopy(read({ on_branch: false, ahead: 3 }))).toBeNull()
  })

  it('should say the two are in step, with nothing to sync', () => {
    expect(branchSyncCopy(read({}))).toEqual({ text: 'In step with GitHub', tone: 'ok', canSync: false })
  })

  it('should count what the machine has that GitHub does not, and the other way', () => {
    expect(branchSyncCopy(read({ uncommitted: 3, ahead: 1 }))).toEqual({
      text: '3 files not committed · 1 commit not on GitHub',
      tone: 'warning',
      canSync: true,
    })
    expect(branchSyncCopy(read({ behind: 2 }))?.text).toBe('GitHub has 2 commits more')
  })

  it('should leave two histories that both moved to the teammate', () => {
    expect(branchSyncCopy(read({ ahead: 1, behind: 1 }))).toEqual({
      text: 'The agent computer and GitHub have both moved on',
      tone: 'warning',
      canSync: false,
    })
  })

  it('should offer to push a branch GitHub does not have yet', () => {
    expect(branchSyncCopy(read({ on_github: false }))).toEqual({
      text: 'Not on GitHub yet',
      tone: 'warning',
      canSync: true,
    })
  })

  it('should say when GitHub did not answer', () => {
    expect(branchSyncCopy(read({ fetched: false }))?.text).toBe("In step with GitHub (GitHub didn't answer)")
  })

  it('should say why a sync failed, and let it be tried again', () => {
    expect(branchSyncCopy(read({}, { error: 'Sync once the teammate has finished this reply.' }))).toEqual({
      text: 'Sync once the teammate has finished this reply.',
      tone: 'danger',
      canSync: true,
    })
  })
})
