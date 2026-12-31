import { afterEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { studioActions } from '@/stores'
import { studioStorage } from '@/stores/studio/studio-store'
import type { StudioPage } from '../utils/studio-pages'
import { useKeptPages } from '../hooks/use-kept-pages'

afterEach(() => studioStorage.flush())

describe('kept tabs', () => {
  it('should keep an app tab loaded once shown, while its tab stays open', () => {
    act(() => studioActions.update('c1', { tabs: ['acme.roadmap', 'tickets'] }))
    const { result, rerender } = renderHook(({ page }) => useKeptPages('c1', page), {
      initialProps: { page: 'tickets' as StudioPage },
    })
    expect(result.current).toEqual([])

    rerender({ page: 'acme.roadmap' })
    rerender({ page: 'tickets' })
    expect(result.current).toEqual(['acme.roadmap'])

    act(() => studioActions.update('c1', { tabs: ['tickets'] }))
    expect(result.current).toEqual([])
  })

  it('should start a closed tab afresh, keeping none of its frame', () => {
    act(() => studioActions.update('c3', { tabs: ['acme.roadmap'] }))
    const { result, rerender } = renderHook(({ page }) => useKeptPages('c3', page), {
      initialProps: { page: 'acme.roadmap' as StudioPage | null },
    })
    act(() => studioActions.update('c3', { tabs: [] }))
    rerender({ page: null })
    act(() => studioActions.update('c3', { tabs: ['acme.roadmap', 'tickets'] }))
    rerender({ page: 'tickets' })

    expect(result.current).toEqual([])
  })

  it('should keep the Code and Previews tabs drawn once shown, and no other built-in tab', () => {
    act(() => studioActions.update('c4', { tabs: ['code', 'design', 'tickets'] }))
    const { result, rerender } = renderHook(({ page }) => useKeptPages('c4', page), {
      initialProps: { page: 'code' as StudioPage },
    })

    rerender({ page: 'tickets' })
    rerender({ page: 'design' })
    rerender({ page: 'tickets' })

    expect(result.current).toEqual(['code', 'design'])
  })
})
