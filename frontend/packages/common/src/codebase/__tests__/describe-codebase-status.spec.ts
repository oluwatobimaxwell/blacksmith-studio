import { describe, expect, it } from 'vitest'
import type { CodebaseAccessStatus } from '@blacksmith/api'
import { describeCodebaseStatus } from '../describe-codebase-status'

const relative = () => '2 hours ago'

function buildCodebaseAccess(overrides: Partial<CodebaseAccessStatus> = {}): CodebaseAccessStatus {
  return {
    repo_linked: true,
    app_installed: true,
    snapshot_state: 'ready',
    captured_at: '2026-05-13T00:00:00Z',
    commit_sha: 'abc1234',
    branch: 'main',
    failure_reason: '',
    is_ready: true,
    ...overrides,
  } as CodebaseAccessStatus
}

describe('describeCodebaseStatus', () => {
  it('should say it is checking while the status is unknown', () => {
    expect(describeCodebaseStatus(undefined, relative)).toMatchObject({
      headline: 'Checking…',
      tone: 'neutral',
      synced: null,
      commit: null,
      canRebuild: false,
    })
  })

  it('should call a ready snapshot ready and carry when, which commit and which branch', () => {
    const status = buildCodebaseAccess({ commit_sha: 'abc1234def' })
    expect(describeCodebaseStatus(status, relative)).toEqual({
      headline: 'Ready',
      detail: null,
      tone: 'success',
      synced: '2 hours ago',
      commit: 'abc1234',
      branch: 'main',
      canRebuild: true,
      isBuilding: false,
    })
  })

  it('should answer no branch rather than an empty one', () => {
    // Every snapshot taken before the branch was recorded has a blank
    // one, and the header has to read that as "unknown" rather than
    // rendering a chip with nothing in it.
    const status = buildCodebaseAccess({ branch: '' })

    expect(describeCodebaseStatus(status, relative).branch).toBeNull()
  })

  it('should not offer a rebuild while one is running', () => {
    const status = buildCodebaseAccess({ snapshot_state: 'pending' })
    expect(describeCodebaseStatus(status, relative)).toMatchObject({
      headline: 'Building the sandbox…',
      tone: 'pending',
      // Cannot start another, and one is already running. Two
      // different facts: a refresh control that reads only the
      // first vanishes the moment somebody presses it.
      canRebuild: false,
      isBuilding: true,
    })
  })

  it('should surface the failure reason and offer a retry', () => {
    const status = buildCodebaseAccess({
      snapshot_state: 'failed',
      failure_reason: 'clone timed out',
    })
    expect(describeCodebaseStatus(status, relative)).toMatchObject({
      headline: 'Build failed',
      detail: 'clone timed out',
      tone: 'danger',
      canRebuild: true,
    })
  })

  it('should explain a missing repository or app before anything else', () => {
    expect(describeCodebaseStatus(buildCodebaseAccess({ repo_linked: false }), relative)).toMatchObject({
      headline: 'No repository connected',
      tone: 'warning',
      canRebuild: false,
    })
    expect(describeCodebaseStatus(buildCodebaseAccess({ app_installed: false }), relative)).toMatchObject({
      headline: 'GitHub app not installed',
      tone: 'warning',
      canRebuild: false,
    })
  })
})
