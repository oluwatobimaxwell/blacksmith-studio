import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeWebSocket, createTestClient } from '../../__tests__/fake-web-socket'
import { ChannelKind } from '../../channel-kind'
import { EventType } from '../../event-type'
import type { RealtimeClient } from '../../realtime-client'
import { useWebsocket, type UseWebsocketOptions } from '../use-websocket'

vi.mock('@blacksmith/api', () => ({
  subscribeTokens: () => () => {},
  getTokenProvider: () => () => 'jwt',
  getTokens: () => ({ access: 'jwt', refresh: 'r' }),
  buildWsUrl: (path: string) => `ws://test${path}`,
}))

const { RealtimeProvider } = await import('../../realtime-provider')

function message(channel: string, event: EventType, data: unknown = null) {
  return { type: 'message', channel, event, data, sender: null }
}

interface Props {
  id: string
  eventType: EventType
  options?: UseWebsocketOptions<unknown>
}

describe('useWebsocket', () => {
  let client: RealtimeClient
  let socket: FakeWebSocket

  const wrapper = ({ children }: { children: ReactNode }) => (
    <RealtimeProvider client={client}>{children}</RealtimeProvider>
  )

  async function render(initialProps: Props) {
    const hook = renderHook(
      ({ id, eventType, options }: Props) => useWebsocket(ChannelKind.Project, id, eventType, options),
      { wrapper, initialProps },
    )
    await waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1))
    socket = FakeWebSocket.latest()
    act(() => socket.accept())
    return hook
  }

  beforeEach(() => {
    FakeWebSocket.instances = []
    client = createTestClient()
  })

  afterEach(() => {
    act(() => client.close())
  })

  it('should keep only its own event type from its own channel, newest `limit` last', async () => {
    const { result } = await render({ id: 'p1', eventType: EventType.Comment, options: { limit: 2 } })

    act(() => {
      socket.push(message('project:p1', EventType.Comment, 1))
      socket.push(message('project:p1', EventType.TaskWork, 'not mine'))
      socket.push(message('project:p2', EventType.Comment, 'other project'))
      socket.push(message('project:p1', EventType.Comment, 2))
      socket.push(message('project:p1', EventType.Comment, 3))
    })

    expect(result.current.messages.map((m) => m.data)).toEqual([2, 3])
    expect(result.current.lastMessage?.data).toBe(3)
  })

  it('should keep only the messages matching where, and not tell onMessage of the rest', async () => {
    const onMessage = vi.fn()
    const { result } = await render({
      id: 'p1',
      eventType: EventType.TaskWork,
      options: { where: { task_id: 't1' }, onMessage },
    })
    const before = result.current.messages

    act(() => socket.push(message('project:p1', EventType.TaskWork, { task_id: 't2', n: 1 })))
    expect(result.current.messages).toBe(before)

    act(() => socket.push(message('project:p1', EventType.TaskWork, { task_id: 't1', n: 2 })))
    expect(result.current.messages.map((m) => (m.data as { n: number }).n)).toEqual([2])
    expect(onMessage).toHaveBeenCalledTimes(1)
  })

  it('should share one join between hooks listening to different event types', async () => {
    const hook = renderHook(
      () => ({
        comments: useWebsocket(ChannelKind.Project, 'p1', EventType.Comment),
        runs: useWebsocket(ChannelKind.Project, 'p1', EventType.TaskWork),
      }),
      { wrapper },
    )
    await waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1))
    socket = FakeWebSocket.latest()
    act(() => socket.accept())

    act(() => {
      socket.push(message('project:p1', EventType.Comment, 'c'))
      socket.push(message('project:p1', EventType.TaskWork, 'r'))
    })

    expect(socket.requests('join')).toHaveLength(1)
    expect(hook.result.current.comments.lastMessage?.data).toBe('c')
    expect(hook.result.current.runs.lastMessage?.data).toBe('r')
  })

  it('should report the connection and the channel moving from joining to joined', async () => {
    const { result } = await render({ id: 'c1', eventType: EventType.Conversation })

    expect(result.current.status).toBe('open')
    expect(result.current.state).toBe('joining')

    act(() => socket.reply('join'))

    await waitFor(() => expect(result.current.state).toBe('joined'))
  })

  it('should report a channel the server refuses as denied', async () => {
    const { result } = await render({ id: 'not-mine', eventType: EventType.Comment })

    act(() => socket.reply('join', { detail: 'not found' }))

    await waitFor(() => expect(result.current.state).toBe('denied'))
  })

  it('should start empty when the id or the event type changes', async () => {
    const { result, rerender } = await render({ id: 'p1', eventType: EventType.Comment })
    act(() => socket.push(message('project:p1', EventType.Comment, 1)))

    rerender({ id: 'p1', eventType: EventType.TaskWork })
    expect(result.current.messages).toEqual([])
    expect(socket.requests('leave')).toEqual([])

    rerender({ id: 'p2', eventType: EventType.TaskWork })
    expect(result.current.messages).toEqual([])
    expect(socket.requests('leave')).toEqual([expect.objectContaining({ channel: 'project:p1' })])
  })

  it('should call the latest onMessage, only for its own event type, without rejoining', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = await render({ id: 'p1', eventType: EventType.Comment, options: { onMessage: first } })

    rerender({ id: 'p1', eventType: EventType.Comment, options: { onMessage: second } })
    act(() => {
      socket.push(message('project:p1', EventType.TaskWork, 'not mine'))
      socket.push(message('project:p1', EventType.Comment, 'mine'))
    })

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
    expect(second).toHaveBeenCalledWith(expect.objectContaining({ data: 'mine' }))
    expect(socket.requests('join')).toHaveLength(1)
  })

  it("should send its data as the hook's event type", async () => {
    const hook = renderHook(
      () => useWebsocket<{ typing: boolean }>(ChannelKind.Conversation, 'c1', EventType.Conversation),
      { wrapper },
    )
    await waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1))
    socket = FakeWebSocket.latest()
    act(() => socket.accept())

    let sent!: Promise<void>
    act(() => {
      sent = hook.result.current.send({ typing: true })
    })
    expect(socket.requests('send')[0]).toMatchObject({
      channel: 'conv:c1',
      event: 'conversation',
      data: { typing: true },
    })

    act(() => socket.reply('send'))
    await expect(sent).resolves.toBeUndefined()
  })

  it('should type what it sends, and allow no sends when the send type is never', () => {
    type Send = (data: { typing: boolean }) => Promise<void>
    const typed: Send = null as unknown as ReturnType<typeof useWebsocket<{ typing: boolean }>>['send']
    const serverOnly = null as unknown as ReturnType<typeof useWebsocket<{ id: string }, never>>['send']

    const noop = () => {
      // @ts-expect-error: data has the wrong shape
      void typed({ typing: 'yes' })
      // @ts-expect-error: nothing can be sent on a server-only event
      void serverOnly({ id: 'x' })
    }
    expect(noop).toBeTypeOf('function')
  })

  it('should empty the buffer on clear', async () => {
    const { result } = await render({ id: 'p1', eventType: EventType.Comment })
    act(() => socket.push(message('project:p1', EventType.Comment, 1)))

    act(() => result.current.clear())

    expect(result.current.messages).toEqual([])
  })

  it('should start from what the channel said before it mounted', async () => {
    const first = await render({ id: 'p1', eventType: EventType.Comment })
    act(() => socket.reply('join'))
    act(() => socket.push(message('project:p1', EventType.Comment, { n: 1 })))

    const late = renderHook(() => useWebsocket(ChannelKind.Project, 'p1', EventType.Comment), { wrapper })

    expect(late.result.current.messages.map((m) => m.data)).toEqual([{ n: 1 }])
    first.unmount()
  })

  it('should ask the server for nothing while the id is empty', async () => {
    renderHook(() => useWebsocket(ChannelKind.Project, '', EventType.Comment), { wrapper })
    await waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1))
    socket = FakeWebSocket.latest()
    act(() => socket.accept())

    expect(socket.requests('join')).toEqual([])
  })
})
