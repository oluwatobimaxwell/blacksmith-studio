import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { useTicketFromAddress } from '../hooks/use-ticket-from-address'

vi.mock('@/api/hooks/tasks', () => ({
  useTaskDetail: ({ taskId }: { taskId: string }) => ({
    data: taskId ? { id: taskId, code: 'LDG-107', title: 'Partial payments' } : undefined,
  }),
}))

function arrive(address: string) {
  const pick = vi.fn()
  const openTab = vi.fn()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>
  )
  const view = renderHook(() => (useTicketFromAddress(pick, openTab), useLocation()), { wrapper })
  return { pick, openTab, view }
}

describe('useTicketFromAddress', () => {
  it('should put the ticket in the composer, open it in the Tickets tab with the chat folded away, and take it off the address', async () => {
    const { pick, openTab, view } = arrive('/new?start=t-107')

    await waitFor(() => expect(view.result.current.search).toBe(''))
    expect(pick).toHaveBeenCalledWith(expect.objectContaining({ id: 't-107', code: 'LDG-107' }))
    expect(openTab).toHaveBeenCalledOnce()
    expect(openTab).toHaveBeenCalledWith('t-107', true)
  })

  it('should do nothing when the address names no ticket', () => {
    const { pick, openTab } = arrive('/new')
    expect(pick).not.toHaveBeenCalled()
    expect(openTab).not.toHaveBeenCalled()
  })
})
