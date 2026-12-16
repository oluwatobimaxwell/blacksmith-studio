import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { tasksPrFilesListQueryKey, type TaskRun } from '@blacksmith/api'
import { useChangesOnPush } from '../hooks/use-changes-on-push'
import { taskTarget } from '@/api/hooks/chat'
import { run } from '../../__tests__/fixtures'

function watch(initial: TaskRun[]) {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(({ runs }) => useChangesOnPush(taskTarget('t1'), runs), {
    wrapper,
    initialProps: { runs: initial },
  })
  return { ...hook, invalidate }
}

const changesKey = { queryKey: tasksPrFilesListQueryKey({ path: { id: 't1' } }) }

describe('useChangesOnPush', () => {
  it('should read nothing again before anything is pushed', () => {
    const { invalidate } = watch([run('a')])

    expect(invalidate).not.toHaveBeenCalled()
  })

  it('should read the change again when a turn pushes a new commit', () => {
    const { invalidate, rerender } = watch([run('a', { commit_sha: 'abc' })])
    expect(invalidate).toHaveBeenCalledWith(changesKey)
    invalidate.mockClear()

    rerender({ runs: [run('a', { commit_sha: 'abc' }), run('b')] })
    expect(invalidate).not.toHaveBeenCalled()

    rerender({ runs: [run('a', { commit_sha: 'abc' }), run('b', { commit_sha: 'def' })] })
    expect(invalidate).toHaveBeenCalledWith(changesKey)
  })
})
