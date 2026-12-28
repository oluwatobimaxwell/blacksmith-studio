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
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>
  )
  const view = renderHook(() => (useTicketFromAddress(pick), useLocation()), { wrapper })
  return { pick, view }
}

describe('useTicketFromAddress', () => {
  it('should put the ticket in the composer, open it in its drawer, and take the start off the address', async () => {
    const { pick, view } = arrive('/new?start=t-107')

    await waitFor(() => expect(view.result.current.search).toBe('?ticket=t-107'))
    expect(pick).toHaveBeenCalledWith(expect.objectContaining({ id: 't-107', code: 'LDG-107' }))
  })

  it('should do nothing when the address names no ticket', () => {
    const { pick, view } = arrive('/new')
    expect(pick).not.toHaveBeenCalled()
    expect(view.result.current.search).toBe('')
  })
})
