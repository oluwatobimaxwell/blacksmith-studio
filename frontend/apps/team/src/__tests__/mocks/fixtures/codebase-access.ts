import type { CodebaseAccessStatus } from '@blacksmith/api'

export function buildCodebaseAccess(overrides: Partial<CodebaseAccessStatus> = {}): CodebaseAccessStatus {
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
  }
}
