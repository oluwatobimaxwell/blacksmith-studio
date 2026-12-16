/**
 * The order the roster arrives in.
 *
 * Every team surface — the project strip, the sprint dashboard's Team
 * row, the rail, the roster page — reads this hook and none of them
 * re-sorts, so the order is settled here once.
 */
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderHook, TestProviders, waitFor } from '@blacksmith/test-utils'
import type { Teammate } from '@blacksmith/api'
import { server } from '@/__tests__/mocks/server'
import { useTeammates } from '@/api/hooks/ai'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const PROJECT_ID = 'p-1'

const wrapper = ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>

function teammate(id: string, kind: 'agent' | 'human'): Teammate {
  return { id, kind, name: id, role: 'Teammate' } as unknown as Teammate
}

/** Humans first, the way the server sends it. */
function serveRoster() {
  server.use(
    http.get(`${API}/api/ai/teammates/`, () =>
      HttpResponse.json([
        teammate('human:1', 'human'),
        teammate('human:2', 'human'),
        teammate('agent:tunde', 'agent'),
        teammate('agent:adaeze', 'agent'),
      ]),
    ),
  )
}

describe('The project roster', () => {
  it('should put the AI teammates first', async () => {
    // They are who the work is done with, and the only rows with
    // faces — a roster in the server's order opened on initials tiles.
    serveRoster()
    const { result } = renderHook(() => useTeammates(PROJECT_ID), { wrapper })

    await waitFor(() => expect(result.current.data).toBeDefined())
    expect(result.current.data?.map((t) => t.kind)).toEqual(['agent', 'agent', 'human', 'human'])
  })

  it('should leave the order within each kind alone', async () => {
    // Registry order for the agents, the caller then join order for
    // the humans. Both are the server's to decide.
    serveRoster()
    const { result } = renderHook(() => useTeammates(PROJECT_ID), { wrapper })

    await waitFor(() => expect(result.current.data).toBeDefined())
    expect(result.current.data?.map((t) => t.id)).toEqual(['agent:tunde', 'agent:adaeze', 'human:1', 'human:2'])
  })
})
