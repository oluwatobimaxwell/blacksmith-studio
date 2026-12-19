import { afterEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { studioActions } from '@/stores'
import { studioStorage } from '@/stores/studio/studio-store'
import type { StudioPage } from '../../screen/utils/studio-pages'
import { useKeptAppPages } from '../hooks/use-kept-app-pages'

afterEach(() => studioStorage.flush())

describe('kept app tabs', () => {
  it('should keep an app tab loaded once shown, while its tab stays open', () => {
    act(() => studioActions.update('c1', { tabs: ['acme.roadmap', 'tickets'] }))
    const { result, rerender } = renderHook(({ page }) => useKeptAppPages('c1', page), {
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
    const { result, rerender } = renderHook(({ page }) => useKeptAppPages('c3', page), {
      initialProps: { page: 'acme.roadmap' as StudioPage | null },
    })
    act(() => studioActions.update('c3', { tabs: [] }))
    rerender({ page: null })
    act(() => studioActions.update('c3', { tabs: ['acme.roadmap', 'tickets'] }))
    rerender({ page: 'tickets' })

    expect(result.current).toEqual([])
  })
})
