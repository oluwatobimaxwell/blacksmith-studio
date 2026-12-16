import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { studioActions } from '../studio-actions'
import { useStudioGo } from '../use-studio-go'

function at(address: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[address]}>
      <Routes>
        <Route path="/:workspaceId/projects/:projectId/*" element={children} />
      </Routes>
    </MemoryRouter>
  )
  return renderHook(() => ({ go: useStudioGo(), location: useLocation() }), { wrapper })
}

describe('useStudioGo', () => {
  it('should open the studio on the chat from elsewhere, shown as asked', () => {
    const { result } = at('/w/projects/p/sprints')

    act(() => result.current.go('s1', () => ({ page: 'tests' })))

    expect(result.current.location.pathname).toBe('/w/projects/p/studio/s1')
    expect(studioActions.get('s1').page).toBe('tests')
  })
})
