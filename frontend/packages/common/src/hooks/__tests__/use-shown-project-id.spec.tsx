import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ProjectScopeContext } from '../project-scope-context'
import { useShownProjectId } from '../use-shown-project-id'

function wrapperAt(url: string, scoped: string | null) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <ProjectScopeContext.Provider value={scoped}>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path="/:workspaceId/projects/:projectId" element={children} />
            <Route path="/:workspaceId/projects" element={children} />
          </Routes>
        </MemoryRouter>
      </ProjectScopeContext.Provider>
    )
  }
}

describe('useShownProjectId', () => {
  it('should take the project the address names over the one the frame shows', () => {
    const { result } = renderHook(useShownProjectId, { wrapper: wrapperAt('/ws/projects/p-url', 'p-frame') })
    expect(result.current).toBe('p-url')
  })

  it("should take the frame's project where the address names none", () => {
    const { result } = renderHook(useShownProjectId, { wrapper: wrapperAt('/ws/projects', 'p-frame') })
    expect(result.current).toBe('p-frame')
  })

  it('should be empty with neither', () => {
    const { result } = renderHook(useShownProjectId, { wrapper: wrapperAt('/ws/projects', null) })
    expect(result.current).toBe('')
  })
})
