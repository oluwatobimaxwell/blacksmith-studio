import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { taskTarget, useChatRunFile } from '@/api/hooks/chat'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const URL_OF_FILE = `${API}/api/tasks/t1/runs/r1/file/toolu_1/`
const change = { path: 'a.ts', status: 'modified', additions: 1, deletions: 0, patch: '@@ -1 +1 @@\n+a' }

function withClient() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

describe('useChatRunFile', () => {
  it('should ask again for a copy that was not there yet while the run goes on', async () => {
    const wrapper = withClient()
    server.use(http.get(URL_OF_FILE, () => new HttpResponse(null, { status: 404 })))
    const first = renderHook(() => useChatRunFile(taskTarget('t1'), 'r1', 'toolu_1', true), { wrapper })
    await waitFor(() => expect(first.result.current.data).toBeNull())
    first.unmount()

    server.use(http.get(URL_OF_FILE, () => HttpResponse.json(change)))
    const again = renderHook(() => useChatRunFile(taskTarget('t1'), 'r1', 'toolu_1', true), { wrapper })

    await waitFor(() => expect(again.result.current.data).toEqual(change))
  })

  it('should read the copy afresh once the run has ended', async () => {
    const wrapper = withClient()
    server.use(http.get(URL_OF_FILE, () => new HttpResponse(null, { status: 404 })))
    const { result, rerender } = renderHook(
      ({ isRunLive }) => useChatRunFile(taskTarget('t1'), 'r1', 'toolu_1', isRunLive),
      {
        wrapper,
        initialProps: { isRunLive: true },
      },
    )
    await waitFor(() => expect(result.current.data).toBeNull())

    server.use(http.get(URL_OF_FILE, () => HttpResponse.json(change)))
    rerender({ isRunLive: false })

    await waitFor(() => expect(result.current.data).toEqual(change))
  })
})
