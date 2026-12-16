import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@blacksmith/test-utils'
import { useMe } from '@blacksmith/common/queries/auth'
import { useOrgCapabilities } from '@/api/hooks/organizations'
import { useCreateProject } from '../use-create-project'

vi.mock('@blacksmith/common/queries/auth')
vi.mock('@/api/hooks/organizations')

const useMeMock = vi.mocked(useMe)
const useCapabilitiesMock = vi.mocked(useOrgCapabilities)

const WORKSPACE = 'ws-uuid'

function inWorkspace() {
  useMeMock.mockReturnValue({
    data: { workspaces: [{ id: WORKSPACE, name: 'Mine', kind: 'team', role: 'member' }], apprentice_enrollments: [] },
    isPending: false,
  } as unknown as ReturnType<typeof useMe>)
}

function mayAddProjects(allowed: boolean, isLoading = false) {
  useCapabilitiesMock.mockReturnValue({
    isLoading,
    can: (capability: string) => allowed && capability === 'can_add_projects',
  } as unknown as ReturnType<typeof useOrgCapabilities>)
}

describe('useCreateProject', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('should answer for the default workspace when the URL has none', () => {
    // Asked from pages mounted above the workspace routes, where a
    // params-only answer would be "no" everywhere.
    inWorkspace()
    mayAddProjects(true)

    const { result } = renderHook(() => useCreateProject())

    expect(result.current.canCreate).toBe(true)
    expect(result.current.setupPath).toBe(`/${WORKSPACE}/setup`)
  })

  it('should not leave a param unsubstituted in the destination', () => {
    inWorkspace()
    mayAddProjects(true)

    const { result } = renderHook(() => useCreateProject())

    expect(result.current.setupPath).not.toContain(':')
  })

  it('should refuse someone without the capability to add projects, whatever their role', () => {
    inWorkspace()
    mayAddProjects(false)

    const { result } = renderHook(() => useCreateProject())

    expect(result.current.canCreate).toBe(false)
  })

  it('should refuse while their capabilities are still loading', () => {
    inWorkspace()
    mayAddProjects(false, true)

    const { result } = renderHook(() => useCreateProject())

    expect([result.current.canCreate, result.current.isLoading]).toEqual([false, true])
  })
})
