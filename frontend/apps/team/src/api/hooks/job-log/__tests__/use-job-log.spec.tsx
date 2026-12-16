/**
 * Watching a job's console.
 *
 * The one hook here that applies its event payload instead of
 * refetching: there is no cache to go stale, and asking the server for
 * five hundred lines to learn one would be absurd. So what matters is
 * that a line lands, that a tab opening mid-run gets what it missed,
 * and that a retry does not read as a continuation of the run that
 * failed.
 */
import type { ReactNode } from 'react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { act, renderHook, TestProviders, waitFor } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import type { RealtimeEvent } from '@blacksmith/common/realtime-v1'

let handler: ((event: RealtimeEvent) => void) | undefined

vi.mock('@blacksmith/common/realtime-v1', async () => {
  const actual = await vi.importActual<typeof import('@/realtime')>('@/realtime')
  return {
    ...actual,
    useSubscription: (_stream: string, _id: string | undefined, onEvent: (event: RealtimeEvent) => void) => {
      handler = onEvent
    },
  }
})

const { useJobLog } = await import('@/api/hooks/job-log')

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const PROJECT = 'proj-1'

const wrapper = ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>

function serve(body: Record<string, unknown> = {}) {
  server.use(
    http.get(`${API}/api/projects/:id/job-log/`, () =>
      HttpResponse.json({ state: 'running', reason: '', lines: [], ...body }),
    ),
  )
}

function send(message: Record<string, unknown>) {
  return act(async () => {
    handler?.({ type: 'job.log', project_id: PROJECT, kind: 'scaffold', ...message } as unknown as RealtimeEvent)
  })
}

function open() {
  return renderHook(() => useJobLog({ projectId: PROJECT, kind: 'scaffold' }), { wrapper })
}

describe('useJobLog', () => {
  beforeEach(() => {
    handler = undefined
  })

  it('should show what was printed before the tab opened', async () => {
    // The socket has no replay, so a tab opening two minutes in would
    // otherwise show an empty box while the job carries on.
    serve({ lines: ['npm install', 'added 412 packages'] })
    const { result } = open()

    await waitFor(() => expect(result.current.lines).toEqual(['npm install', 'added 412 packages']))
  })

  it('should append a line as it arrives', async () => {
    serve({ lines: ['npm install'] })
    const { result } = open()
    await waitFor(() => expect(result.current.lines).toHaveLength(1))

    await send({ line: 'added 412 packages' })

    expect(result.current.lines).toEqual(['npm install', 'added 412 packages'])
  })

  it('should carry why it failed', async () => {
    serve()
    const { result } = open()

    await send({ state: 'failed', reason: 'GitHub said no.' })

    expect(result.current.state).toBe('failed')
    expect(result.current.reason).toBe('GitHub said no.')
  })

  it('should clear the console when a retry starts', async () => {
    // The failed attempt's output above a running one would be a lie
    // about what is happening.
    serve({ lines: ['npm ERR! code E404'], state: 'failed', reason: 'It broke.' })
    const { result } = open()
    await waitFor(() => expect(result.current.lines).toHaveLength(1))

    await send({ state: 'running' })

    expect(result.current.lines).toEqual([])
    expect(result.current.state).toBe('running')
    expect(result.current.reason).toBe('')
  })

  it('should ignore another job running on the same project', async () => {
    serve()
    const { result } = open()

    await send({ kind: 'deploy', line: 'not mine' })
    await send({ type: 'sprint.changed', line: 'not mine either' })

    expect(result.current.lines).toEqual([])
  })
})
