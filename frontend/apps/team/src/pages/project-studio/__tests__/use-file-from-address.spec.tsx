import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { useFileFromAddress } from '../hooks/use-file-from-address'

function arrive(address: string) {
  const openCode = vi.fn()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>
  )
  const view = renderHook(() => (useFileFromAddress(openCode), useLocation()), { wrapper })
  return { openCode, view }
}

describe('useFileFromAddress', () => {
  it('should open the file the address asks for once, and take it off the address', async () => {
    const { openCode, view } = arrive('/studio/s1?open=docs%2Fa.md&start=t-1')

    await waitFor(() => expect(view.result.current.search).toBe('?start=t-1'))
    expect(openCode).toHaveBeenCalledOnce()
    expect(openCode).toHaveBeenCalledWith('docs/a.md')
  })

  it('should open nothing when the address asks for no file', () => {
    expect(arrive('/studio/s1').openCode).not.toHaveBeenCalled()
  })
})
