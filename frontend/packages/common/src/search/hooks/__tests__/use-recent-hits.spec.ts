/**
 * Recents are a jump list for the person signed in, in the project they are in.
 *
 * The thing worth holding is the fence: a recent is a row that leads
 * somewhere inside one project, so a slot shared across projects put
 * project A's work at the top of project B's palette and every row in
 * it led somewhere the reader had not asked to go.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@blacksmith/test-utils'
import { useRecentHits } from '../use-recent-hits'
import type { RowHit } from '../../types'

/** Where a row sits. Never read here — recents key off the project the
 *  hook is asked about, not off anything inside the row. */
const TRAIL = {
  workspaceId: 'w-1',
  workspaceName: 'Northwind',
  projectId: 'project-a',
  projectName: 'Atlas',
  parentId: '',
  parentLabel: '',
}

const hit = (id: string, title: string): RowHit => ({
  id,
  kind: 'task',
  title,
  trail: TRAIL,
})

describe('useRecentHits', () => {
  beforeEach(() => window.localStorage.clear())

  it('should keep what was opened in the project it was opened from', () => {
    const inA = renderHook(() => useRecentHits('u-1', 'project-a'))
    act(() => inA.result.current.rememberHit(hit('t-1', 'Fix the login loop')))

    expect(inA.result.current.hits.map((row) => row.id)).toEqual(['t-1'])

    const inB = renderHook(() => useRecentHits('u-1', 'project-b'))
    expect(inB.result.current.hits).toEqual([])
  })

  it('should follow the reader from one project to the next', () => {
    const { result, rerender } = renderHook(({ projectId }) => useRecentHits('u-1', projectId), {
      initialProps: { projectId: 'project-a' },
    })
    act(() => result.current.rememberHit(hit('t-1', 'Fix the login loop')))

    // The palette is not remounted when the project changes under it —
    // the slot has to be re-read rather than kept from the last one.
    rerender({ projectId: 'project-b' })
    expect(result.current.hits).toEqual([])

    rerender({ projectId: 'project-a' })
    expect(result.current.hits.map((row) => row.id)).toEqual(['t-1'])
  })

  it('should clear only the project it was asked about', () => {
    const inA = renderHook(() => useRecentHits('u-1', 'project-a'))
    act(() => inA.result.current.rememberHit(hit('t-1', 'Fix the login loop')))
    const inB = renderHook(() => useRecentHits('u-1', 'project-b'))
    act(() => inB.result.current.rememberHit(hit('t-2', 'Ship the digest')))

    act(() => inB.result.current.clear())

    expect(inB.result.current.hits).toEqual([])
    const reopened = renderHook(() => useRecentHits('u-1', 'project-a'))
    expect(reopened.result.current.hits.map((row) => row.id)).toEqual(['t-1'])
  })

  it('should remember nothing at all without a project', () => {
    const { result } = renderHook(() => useRecentHits('u-1', undefined))

    act(() => result.current.rememberHit(hit('t-1', 'Fix the login loop')))

    // Nothing is persisted, so nothing can surface somewhere it does
    // not belong the next time a project is open.
    expect(window.localStorage.length).toBe(0)
  })

  it("should not show one person's recents to another signed in on the same project", () => {
    const first = renderHook(() => useRecentHits('u-1', 'project-a'))
    act(() => first.result.current.rememberHit({ ...hit('c-1', 'My private chat'), kind: 'session' }))

    const second = renderHook(() => useRecentHits('u-2', 'project-a'))

    expect(second.result.current.hits).toEqual([])
  })

  it('should remember nothing for nobody signed in', () => {
    const { result } = renderHook(() => useRecentHits(undefined, 'project-a'))

    act(() => result.current.rememberHit(hit('t-1', 'Fix the login loop')))

    expect(window.localStorage.length).toBe(0)
  })

  it("should drop the recents kept before they were each person's own", () => {
    window.localStorage.setItem('search:recent-hits', '[]')
    window.localStorage.setItem('search:recent-hits:project-a', JSON.stringify([hit('c-1', "Somebody's chat")]))

    renderHook(() => useRecentHits('u-1', 'project-a'))

    expect(window.localStorage.getItem('search:recent-hits')).toBeNull()
    expect(window.localStorage.getItem('search:recent-hits:project-a')).toBeNull()
  })
})
