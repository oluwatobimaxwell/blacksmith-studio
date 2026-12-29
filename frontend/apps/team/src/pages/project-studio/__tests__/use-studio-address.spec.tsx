import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { studioActions } from '@/stores'
import { useStudioAddress } from '../hooks/use-studio-address'

const CHAT = '/:workspaceId/projects/:projectId/studio/:sessionId'

function arrive(chatId: string, address: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[address]}>
      <Routes>
        <Route path={`${CHAT}/:view`} element={children} />
        <Route path={CHAT} element={children} />
      </Routes>
    </MemoryRouter>
  )
  return renderHook(() => ({ isArriving: useStudioAddress(chatId, chatId), location: useLocation() }), { wrapper })
}

describe('useStudioAddress', () => {
  it('should finish arriving at a chat opened on one of its tabs, with the tab shown', async () => {
    const { result } = arrive('sa1', '/w/projects/p/studio/sa1/code?tabs=code')

    await waitFor(() => expect(result.current.isArriving).toBe(false))
    expect(result.current.location.pathname).toBe('/w/projects/p/studio/sa1')
    expect(studioActions.get('sa1')).toMatchObject({ page: 'code', tabs: ['code'] })
  })

  it('should make each new place in the chat a history entry once it has arrived', async () => {
    const { result } = arrive('sa2', '/w/projects/p/studio/sa2/code?tabs=code')
    await waitFor(() => expect(result.current.isArriving).toBe(false))
    const arrived = result.current.location.key

    act(() => studioActions.update('sa2', { page: 'tickets', tabs: ['code', 'tickets'] }))

    expect(result.current.location.key).not.toBe(arrived)
  })
})
