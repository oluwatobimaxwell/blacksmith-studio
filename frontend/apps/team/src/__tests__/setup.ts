import { createElement } from 'react'
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { server } from './mocks/server'
import { resetMockState } from './mocks/state'

// Stores start afresh in each test (`__mocks__/zustand.ts`).
vi.mock('zustand')

// ApexCharts measures a real DOM on mount; in jsdom the kit charts
// render as a marker carrying the chart type instead.
vi.mock('react-apexcharts', () => ({
  default: (props: { type?: string; options?: { chart?: { type?: string } } }) =>
    createElement('div', {
      'data-testid': 'apex-chart',
      'data-chart-type': props.type ?? props.options?.chart?.type ?? '',
    }),
}))

// The realtime socket belongs to the app root, and a spec renders a
// page. Subscribing under test would mean either mounting a provider
// no page mounts itself, or a bare throw from `useRealtime` that
// surfaces as "the page did not render".
//
// A no-op, not a fake: the provider's refcounting is tested against
// the real module in `src/realtime/__tests__`, and a spec that wants
// to drive events mocks this itself — `use-job-log.spec.tsx`
// does.
vi.mock('@blacksmith/common/realtime-v1', async () => {
  const actual = await vi.importActual<typeof import('@blacksmith/common/realtime-v1')>(
    '@blacksmith/common/realtime-v1',
  )
  return { ...actual, useSubscription: () => {} }
})

// The same for the v2 socket: a channel no spec joins, idle and empty.
// The `api/ws-v2` specs mock this themselves to deliver messages.
vi.mock('@blacksmith/common/realtime', async () => {
  const actual = await vi.importActual<typeof import('@blacksmith/common/realtime')>('@blacksmith/common/realtime')
  return {
    ...actual,
    useWebsocket: () => ({
      messages: [],
      lastMessage: null,
      status: 'idle',
      state: 'idle',
      send: () => Promise.resolve(),
      clear: () => {},
    }),
    useChannelEvent: () => {},
  }
})

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
beforeEach(() => {
  resetMockState()
})
