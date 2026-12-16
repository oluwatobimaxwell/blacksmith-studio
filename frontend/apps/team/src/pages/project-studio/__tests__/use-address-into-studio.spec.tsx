import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { studioActions } from '@/stores'
import { useAddressIntoStudio } from '../hooks/use-address-into-studio'

const CHAT_VIEW = '/:workspaceId/projects/:projectId/studio/:sessionId/:view'
const CHAT = '/:workspaceId/projects/:projectId/studio/:sessionId'

function arrive(address: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[address]}>
      <Routes>
        <Route path={CHAT_VIEW} element={children} />
        <Route path={CHAT} element={children} />
      </Routes>
    </MemoryRouter>
  )
  return renderHook(() => ({ isArriving: useAddressIntoStudio('s1'), location: useLocation() }), { wrapper })
}

describe('useAddressIntoStudio', () => {
  it('should read how an address shows the chat into its view once, and put the address back to the chat alone', async () => {
    const { result } = arrive('/w/projects/p/studio/s1/code?tabs=code&file=a.py&start=t-1')

    await waitFor(() => expect(result.current.isArriving).toBe(false))
    expect(result.current.location.pathname).toBe('/w/projects/p/studio/s1')
    expect(result.current.location.search).toBe('?start=t-1')
    expect(studioActions.get('s1')).toMatchObject({ page: 'code', tabs: ['code'], file: 'a.py' })
  })

  it('should leave an address that names the chat alone as it is', () => {
    const { result } = arrive('/w/projects/p/studio/s1')

    expect(result.current.isArriving).toBe(false)
    expect(result.current.location.pathname).toBe('/w/projects/p/studio/s1')
  })
})
