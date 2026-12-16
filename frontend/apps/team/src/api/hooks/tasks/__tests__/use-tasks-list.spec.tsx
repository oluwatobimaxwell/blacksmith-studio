/**
 * How many tasks one request for a sprint asks the server for.
 *
 * Every caller of this hook treats the result as the whole sprint —
 * the board renders it whole, task navigation walks it as one
 * sequence, "my open work" filters and caps it client-side. The
 * server's own default page size is 20, so a sprint past that count
 * was silently missing tasks on every one of those surfaces.
 */
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderHook, TestProviders, waitFor } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { useTasksList } from '@/api/hooks/tasks'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const SPRINT_ID = 'sp-1'

const wrapper = ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>

describe("A sprint's task list", () => {
  it('should ask for the whole sprint in one request', async () => {
    let requestedPageSize: string | null = null
    server.use(
      http.get(`${API}/api/tasks/`, ({ request }) => {
        requestedPageSize = new URL(request.url).searchParams.get('page_size')
        return HttpResponse.json({
          count: 0,
          total_pages: 0,
          page: 1,
          page_size: 100,
          next: null,
          previous: null,
          results: [],
        })
      }),
    )
    const { result } = renderHook(() => useTasksList({ sprintId: SPRINT_ID }), { wrapper })

    await waitFor(() => expect(result.current.data).toBeDefined())
    // 100 is the server's own ceiling
    // (`StandardPageNumberPagination.max_page_size`) — the highest a
    // single request can ask for.
    expect(requestedPageSize).toBe('100')
  })
})
