import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { studioActions } from '../studio-actions'
import { useStudioHistory } from '../use-studio-history'

function onChat(chatId: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={['/w/projects/p/studio/' + chatId]}>{children}</MemoryRouter>
  )
  return renderHook(() => (useStudioHistory(chatId), { location: useLocation(), navigate: useNavigate() }), {
    wrapper,
  })
}

describe('useStudioHistory', () => {
  it('should make each new place a history entry, and put the chat back where Back and Forward land', () => {
    const { result } = onChat('h1')
    const first = result.current.location.key

    act(() => studioActions.update('h1', { page: 'tickets', tabs: ['tickets'], work: '/w/projects/p/backlog' }))
    expect(result.current.location.key).not.toBe(first)

    act(() => result.current.navigate(-1))
    expect(studioActions.get('h1')).toMatchObject({ page: '', tabs: [], work: '' })

    act(() => result.current.navigate(1))
    expect(studioActions.get('h1')).toMatchObject({ page: 'tickets', tabs: ['tickets'], work: '/w/projects/p/backlog' })
  })

  it('should not make an entry for what is done in a place, such as a search', () => {
    const { result } = onChat('h2')
    const first = result.current.location.key

    act(() => studioActions.update('h2', { query: 'limit' }))

    expect(result.current.location.key).toBe(first)
  })
})
