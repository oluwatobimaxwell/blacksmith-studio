import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { lastProjectActions, useLastProjectId } from '@/stores'

describe('last projects', () => {
  it('should have none for a workspace before a project opens, then the one opened last in each', () => {
    const { result, rerender } = renderHook(({ id }) => useLastProjectId(id), { initialProps: { id: 'ws-1' } })
    expect(result.current).toBeNull()

    lastProjectActions.keep('ws-1', 'p-1')
    lastProjectActions.keep('ws-1', 'p-2')
    lastProjectActions.keep('ws-2', 'p-9')
    rerender({ id: 'ws-1' })
    expect(result.current).toBe('p-2')

    rerender({ id: 'ws-2' })
    expect(result.current).toBe('p-9')
  })
})
