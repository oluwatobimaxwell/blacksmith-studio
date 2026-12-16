import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useProvisioning } from '../use-provisioning'

const rebuild = vi.fn()
const codebase = vi.hoisted(() => ({ data: undefined as { snapshot_state: string } | undefined }))

vi.mock('../../../queries/projects', () => ({
  useProject: () => ({ data: { github_installation_id: 1, repo_full_name: 'octo/repo' } }),
  useUpdateProject: () => ({ mutate: vi.fn() }),
  useDetectInstallation: () => ({ mutate: vi.fn(), isPending: false }),
  useRebuildCodebaseAccess: () => ({ mutate: rebuild, isPending: false }),
}))
vi.mock('../../../queries/job-log', () => ({ useJobLog: () => ({ lines: [] }) }))
vi.mock('../../../github', () => ({ useProjectInstallUrl: () => '' }))
vi.mock('../../../codebase', () => ({ useCodebaseAccess: () => codebase }))

describe('useProvisioning', () => {
  beforeEach(() => rebuild.mockClear())

  it('should not start a build before it knows whether one is running', () => {
    codebase.data = undefined
    renderHook(() => useProvisioning('p1'))
    expect(rebuild).not.toHaveBeenCalled()
  })

  it('should leave a running build alone', () => {
    codebase.data = { snapshot_state: 'pending' }
    renderHook(() => useProvisioning('p1'))
    expect(rebuild).not.toHaveBeenCalled()
  })

  it('should start the first build', () => {
    codebase.data = { snapshot_state: 'missing' }
    renderHook(() => useProvisioning('p1'))
    expect(rebuild).toHaveBeenCalledOnce()
  })

  it('should offer a retry once the build has failed', () => {
    codebase.data = { snapshot_state: 'failed' }
    const { result } = renderHook(() => useProvisioning('p1'))
    expect(rebuild).not.toHaveBeenCalled()
    result.current.retryBuild()
    expect(rebuild).toHaveBeenCalledOnce()
  })
})
