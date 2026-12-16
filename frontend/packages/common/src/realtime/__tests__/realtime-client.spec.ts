import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RealtimeClient } from '../realtime-client'
import { EventType } from '../event-type'
import { RealtimeError } from '../realtime-error'
import { FakeWebSocket, createTestClient } from './fake-web-socket'

async function connect(client: RealtimeClient, channels?: string[]): Promise<FakeWebSocket> {
  const before = FakeWebSocket.instances.length
  client.open()
  await vi.waitFor(() => expect(FakeWebSocket.instances.length).toBe(before + 1))
  const socket = FakeWebSocket.latest()
  socket.accept(channels)
  return socket
}

describe('RealtimeClient', () => {
  let client: RealtimeClient

  beforeEach(() => {
    FakeWebSocket.instances = []
    client = createTestClient()
  })

  afterEach(() => {
    client.close()
  })

  it('should join a channel once however many listeners want it, and leave with the last', async () => {
    const socket = await connect(client)

    const first = client.subscribe('project:p1', () => {})
    const second = client.subscribe('project:p1', () => {})
    first()

    expect(socket.requests('join')).toHaveLength(1)
    expect(socket.requests('leave')).toHaveLength(0)

    second()

    expect(socket.requests('leave')).toEqual([expect.objectContaining({ channel: 'project:p1' })])
  })

  it('should join channels subscribed before the connection was ready', async () => {
    client.subscribe('project:p1', () => {})
    expect(client.getChannelState('project:p1')).toBe('joining')

    const socket = await connect(client)
    socket.reply('join')

    await vi.waitFor(() => expect(client.getChannelState('project:p1')).toBe('joined'))
  })

  it('should rejoin every held channel after a reconnect', async () => {
    const socket = await connect(client)
    client.subscribe('project:p1', () => {})
    socket.reply('join')
    await vi.waitFor(() => expect(client.getChannelState('project:p1')).toBe('joined'))

    socket.drop()
    expect(client.getStatus()).toBe('connecting')
    expect(client.getChannelState('project:p1')).toBe('joining')

    await vi.waitFor(() => expect(FakeWebSocket.instances).toHaveLength(2))
    const next = FakeWebSocket.latest()
    next.accept()

    expect(next.requests('join')).toEqual([expect.objectContaining({ channel: 'project:p1' })])
  })

  it('should count a join after a lost connection as a rejoin', async () => {
    const socket = await connect(client)
    client.subscribe('project:p1', () => {})
    socket.reply('join')
    await vi.waitFor(() => expect(client.getJoinCount('project:p1')).toBe(1))

    socket.drop()
    await vi.waitFor(() => expect(FakeWebSocket.instances).toHaveLength(2))
    const next = FakeWebSocket.latest()
    next.accept()
    next.reply('join')

    await vi.waitFor(() => expect(client.getJoinCount('project:p1')).toBe(2))
  })

  it('should ask again for a channel the server never answered', async () => {
    client.close()
    client = createTestClient({ replyTimeoutMs: 150, joinRetryMs: 5 })
    const socket = await connect(client)
    client.subscribe('project:p1', () => {})

    await vi.waitFor(() => expect(socket.requests('join').length).toBeGreaterThan(1), { timeout: 2000 })
    socket.reply('join')

    await vi.waitFor(() => expect(client.getChannelState('project:p1')).toBe('joined'))
  })

  it('should renew every joined channel without moving its state', async () => {
    client.close()
    client = createTestClient({ renewEveryMs: 10 })
    const socket = await connect(client, ['user:7'])
    client.subscribe('project:p1', () => {})
    socket.reply('join')
    await vi.waitFor(() => expect(client.getChannelState('project:p1')).toBe('joined'))

    await vi.waitFor(() => {
      const joins = socket.requests('join').map((request) => request.channel)
      expect(joins).toEqual(expect.arrayContaining(['user:7']))
      expect(joins.filter((channel) => channel === 'project:p1').length).toBeGreaterThan(1)
    })
    expect(client.getChannelState('project:p1')).toBe('joined')
    expect(client.getJoinCount('project:p1')).toBe(1)
  })

  it('should treat the channels in `ready` as joined without asking, and never leave them', async () => {
    const socket = await connect(client, ['user:7'])

    const release = client.subscribe('user:7', () => {})
    release()

    expect(socket.sent).toEqual([])
  })

  it("should deliver a message only to its own channel's listeners", async () => {
    const socket = await connect(client)
    const onProject = vi.fn()
    const onOther = vi.fn()
    client.subscribe('project:p1', onProject)
    client.subscribe('project:p2', onOther)

    socket.push({ type: 'message', channel: 'project:p1', event: 'sprint', data: { id: 1 }, sender: null })

    expect(onProject).toHaveBeenCalledWith({
      channel: 'project:p1',
      event: 'sprint',
      data: { id: 1 },
      sender: null,
    })
    expect(onOther).not.toHaveBeenCalled()
  })

  it('should keep delivering to other listeners when one throws', async () => {
    const socket = await connect(client)
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const survivor = vi.fn()
    client.subscribe('project:p1', () => {
      throw new Error('boom')
    })
    client.subscribe('project:p1', survivor)

    socket.push({ type: 'message', channel: 'project:p1', event: 'sprint', data: null, sender: null })

    expect(survivor).toHaveBeenCalledOnce()
    errors.mockRestore()
  })

  it('should ignore frames it cannot read', async () => {
    const socket = await connect(client)
    const listener = vi.fn()
    client.subscribe('project:p1', listener)

    socket.dispatchEvent(new MessageEvent('message', { data: 'not json' }))
    socket.push({ type: 'message', channel: 'project:p1' })

    expect(listener).not.toHaveBeenCalled()
    expect(client.getStatus()).toBe('open')
  })

  it('should mark a channel denied when the server refuses the join', async () => {
    const socket = await connect(client)
    client.subscribe('project:p1', () => {})

    socket.reply('join', { detail: 'not found' })

    await vi.waitFor(() => expect(client.getChannelState('project:p1')).toBe('denied'))
  })

  it('should stop reconnecting on 4401 and reopen once reauthenticated', async () => {
    const onUnauthenticated = vi.fn()
    client = createTestClient({ onUnauthenticated })
    const socket = await connect(client)

    socket.drop(4401)
    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(client.getStatus()).toBe('unauthenticated')
    expect(onUnauthenticated).toHaveBeenCalledOnce()
    expect(FakeWebSocket.instances).toHaveLength(1)

    client.reauthenticate()

    await vi.waitFor(() => expect(FakeWebSocket.instances).toHaveLength(2))
  })

  it('should ignore reauthenticate while the token is still accepted', async () => {
    await connect(client)

    client.reauthenticate()
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(FakeWebSocket.instances).toHaveLength(1)
  })

  it("should resolve a send on ok and reject it with the server's reason on error", async () => {
    const socket = await connect(client)

    const accepted = client.send('conv:c1', EventType.Conversation, { on: true })
    expect(socket.requests('send')[0]).toMatchObject({ channel: 'conv:c1', event: 'conversation', data: { on: true } })
    socket.reply('send')
    await expect(accepted).resolves.toBeUndefined()

    const refused = client.send('project:p1', EventType.Sprint)
    socket.reply('send', { detail: 'sending not allowed' })
    await expect(refused).rejects.toMatchObject({ reason: 'server', message: 'sending not allowed' })
  })

  it('should tell the server the person is here', async () => {
    const socket = await connect(client)

    const told = client.here()
    expect(socket.requests('here')).toHaveLength(1)
    socket.reply('here')

    await expect(told).resolves.toBeUndefined()
  })

  it('should reject a send while disconnected, and one in flight when the connection drops', async () => {
    await expect(client.send('conv:c1', EventType.Conversation)).rejects.toBeInstanceOf(RealtimeError)

    const socket = await connect(client)
    const inFlight = client.send('conv:c1', EventType.Conversation)
    socket.drop()

    await expect(inFlight).rejects.toMatchObject({ reason: 'disconnected' })
  })

  it('should reject a request the server never answers', async () => {
    client = createTestClient({ replyTimeoutMs: 20 })
    await connect(client)

    await expect(client.send('conv:c1', EventType.Conversation)).rejects.toMatchObject({ reason: 'timeout' })
  })

  it('should stop reconnecting once closed', async () => {
    const socket = await connect(client)

    client.close()
    socket.drop()
    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(client.getStatus()).toBe('closed')
    expect(FakeWebSocket.instances).toHaveLength(1)
  })
})
