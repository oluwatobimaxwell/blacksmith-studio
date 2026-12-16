import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ProjectHomePanel } from '../../types'
import { useHomeDetail } from '../use-home-detail'

function panel(isOpen: boolean, onClose = vi.fn()): ProjectHomePanel {
  return { isOpen, onClose, header: null, content: null, persistWidthKey: 'k' }
}

function atUrl(search: string) {
  return ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[`/p${search}`]}>{children}</MemoryRouter>
  )
}

describe('useHomeDetail', () => {
  it('should show nothing when neither the info nor the view panel is open', () => {
    const { result } = renderHook(() => useHomeDetail(panel(false)), { wrapper: atUrl('') })

    expect(result.current.showing).toBeNull()
  })

  it('should show the view panel when only it is open', () => {
    const { result } = renderHook(() => useHomeDetail(panel(true)), { wrapper: atUrl('') })

    expect(result.current.showing).toBe('view')
  })

  it('should close the view panel when the info is opened', () => {
    const onClose = vi.fn()
    const { result } = renderHook(() => useHomeDetail(panel(true, onClose)), { wrapper: atUrl('') })

    act(() => result.current.toggleInfo())

    expect(onClose).toHaveBeenCalled()
    expect(result.current.isInfoOpen).toBe(true)
  })

  it('should close the info when the view panel opens', () => {
    const { result, rerender } = renderHook(({ open }: { open: boolean }) => useHomeDetail(panel(open)), {
      wrapper: atUrl('?info=1'),
      initialProps: { open: false },
    })
    expect(result.current.showing).toBe('info')

    rerender({ open: true })

    expect(result.current.showing).toBe('view')
  })

  it('should swap the info for the notifications in one go', () => {
    const { result } = renderHook(() => useHomeDetail(panel(false)), { wrapper: atUrl('?info=1') })

    act(() => result.current.toggleNotifications())

    expect(result.current.showing).toBe('notifications')
    expect(result.current.isInfoOpen).toBe(false)
  })

  it('should swap the notifications back for the info', () => {
    const { result } = renderHook(() => useHomeDetail(panel(false)), { wrapper: atUrl('?notifications=1') })

    act(() => result.current.toggleInfo())

    expect(result.current.showing).toBe('info')
    expect(result.current.isNotificationsOpen).toBe(false)
  })

  it('should close the notifications when they are toggled again', () => {
    const { result } = renderHook(() => useHomeDetail(panel(false)), { wrapper: atUrl('?notifications=1') })

    act(() => result.current.toggleNotifications())

    expect(result.current.showing).toBeNull()
  })
})
