import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeWebSocket, createTestClient } from '../../__tests__/fake-web-socket'
import { ChannelKind } from '../../channel-kind'
import { EventType } from '../../event-type'
import type { RealtimeClient } from '../../realtime-client'
import { useOnRejoin } from '../use-on-rejoin'
import { useWebsocket } from '../use-websocket'

vi.mock('@blacksmith/api', () => ({
  subscribeTokens: () => () => {},
  getTokenProvider: () => () => 'jwt',
  getTokens: () => ({ access: 'jwt', refresh: 'r' }),
  buildWsUrl: (path: string) => `ws://test${path}`,
}))

const { RealtimeProvider } = await import('../../realtime-provider')

describe('useOnRejoin', () => {
  let client: RealtimeClient

  beforeEach(() => {
    FakeWebSocket.instances = []
    client = createTestClient()
  })

  afterEach(() => {
    act(() => client.close())
  })

  const wrapper = ({ children }: { children: ReactNode }) => (
    <RealtimeProvider client={client}>{children}</RealtimeProvider>
  )

  it('should re-read after the channel is joined again, and not on the first join', async () => {
    const onRejoin = vi.fn()
    renderHook(
      () => {
        useWebsocket(ChannelKind.Project, 'p1', EventType.TaskLive)
        useOnRejoin(ChannelKind.Project, 'p1', onRejoin)
      },
      { wrapper },
    )
    await waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1))
    const socket = FakeWebSocket.latest()
    act(() => socket.accept())
    act(() => socket.reply('join'))
    await waitFor(() => expect(client.getChannelState('project:p1')).toBe('joined'))
    expect(onRejoin).not.toHaveBeenCalled()

    act(() => socket.drop())
    await waitFor(() => expect(FakeWebSocket.instances).toHaveLength(2))
    const next = FakeWebSocket.latest()
    act(() => next.accept())
    act(() => next.reply('join'))

    await waitFor(() => expect(onRejoin).toHaveBeenCalledTimes(1))
  })
})
