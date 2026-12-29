import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { sessionTarget, useChatHistory } from '@/api/hooks/chat'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const URL_OF_HISTORY = `${API}/api/project-sessions/s1/history/`

const run = (id: string, at: string) => ({ id, created_at: at })
const message = (id: string, at: string) => ({ id, created_at: at })

function withClient() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

/** Two pages: the newest, starting at 10:05, and the one before it, reaching the chat's start. */
function servePages(asked: (string | null)[] = []) {
  server.use(
    http.get(URL_OF_HISTORY, ({ request }) => {
      const upto = new URL(request.url).searchParams.get('upto')
      asked.push(upto)
      return HttpResponse.json(
        upto === null
          ? { runs: [run('r3', '10:07'), run('r4', '10:09')], messages: [message('m3', '10:06')], start: '10:05' }
          : { runs: [run('r1', '10:01'), run('r2', '10:05')], messages: [message('m1', '10:00')], start: null },
      )
    }),
  )
  return asked
}

describe('useChatHistory', () => {
  it('should read the newest turns first and say older ones are left', async () => {
    servePages()

    const { result } = renderHook(() => useChatHistory(sessionTarget('p1', 's1')), { wrapper: withClient() })

    await waitFor(() => expect(result.current.runs.map((each) => each.id)).toEqual(['r3', 'r4']))
    expect(result.current.messages.map((each) => each.id)).toEqual(['m3'])
    expect(result.current.start).toBe('10:05')
    expect(result.current.older.hasOlder).toBe(true)
  })

  it('should put an older page before the newer one, read back from where the newer starts', async () => {
    const asked = servePages()
    const { result } = renderHook(() => useChatHistory(sessionTarget('p1', 's1')), { wrapper: withClient() })
    await waitFor(() => expect(result.current.older.hasOlder).toBe(true))

    act(() => result.current.older.onLoad())

    await waitFor(() => expect(result.current.runs.map((each) => each.id)).toEqual(['r1', 'r2', 'r3', 'r4']))
    expect(result.current.messages.map((each) => each.id)).toEqual(['m1', 'm3'])
    expect(asked).toEqual([null, '10:05'])
    expect(result.current.start).toBeNull()
    expect(result.current.older.hasOlder).toBe(false)
  })
})
