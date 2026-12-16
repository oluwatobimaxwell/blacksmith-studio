import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useOpenNamedChat } from '../hooks/use-open-named-chat'

const at =
  (url: string) =>
  ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>

describe('useOpenNamedChat', () => {
  it('should open the panel when the link names one of its chats', () => {
    const view = { open: vi.fn() }
    renderHook(() => useOpenNamedChat(view), { wrapper: at('/infrastructures?chat=s-1') })

    expect(view.open).toHaveBeenCalled()
  })

  it('should leave the panel as it was left when no chat is named', () => {
    const view = { open: vi.fn() }
    renderHook(() => useOpenNamedChat(view), { wrapper: at('/infrastructures') })

    expect(view.open).not.toHaveBeenCalled()
  })
})
