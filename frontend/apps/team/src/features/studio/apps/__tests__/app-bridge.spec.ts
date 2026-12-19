import { describe, expect, it, vi } from 'vitest'
import { APP_BRIDGE_PROTOCOL, contextChanged, rpcMessageOf, type AppHostContext } from '../utils/app-bridge'
import { bridgeAnswer } from '../utils/bridge-answer'

const context: AppHostContext = {
  theme: 'dark',
  styles: { variables: { '--canvas-bg': '#000' } },
  studio: {
    workspaceId: 'w1',
    projectId: 'p1',
    chat: { kind: 'chat', id: 'c1' },
    branch: '',
    personId: 7,
  },
}

const relay = vi.fn(async (id: string | number) => ({ jsonrpc: '2.0', id, result: 'relayed' }))
const state = { read: vi.fn(() => ({ tab: 'roadmap' })), save: vi.fn() }
const tools = { context, relay, state }

describe('app bridge', () => {
  it('should read only JSON-RPC messages that name a method', () => {
    expect(rpcMessageOf({ jsonrpc: '2.0', id: 1, method: 'ui/initialize' })).not.toBeNull()
    expect(rpcMessageOf({ type: 'canvas:height' })).toBeNull()
    expect(rpcMessageOf({ jsonrpc: '2.0', id: 1, result: {} })).toBeNull()
    expect(rpcMessageOf('hello')).toBeNull()
  })

  it('should answer initialize with the protocol and where the screen is open', async () => {
    const reply = await bridgeAnswer({ jsonrpc: '2.0', id: 3, method: 'ui/initialize' }, tools)

    expect(reply).toMatchObject({
      jsonrpc: '2.0',
      id: 3,
      result: { protocolVersion: APP_BRIDGE_PROTOCOL, hostContext: context, studio: { state: { tab: 'roadmap' } } },
    })
  })

  it('should keep the view a screen saves, for its next start', async () => {
    const params = { state: { tab: 'board', scroll: 120 } }

    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 5, method: 'studio/state/set', params }, tools)).toEqual({
      jsonrpc: '2.0',
      id: 5,
      result: {},
    })
    expect(state.save).toHaveBeenCalledWith('{"tab":"board","scroll":120}')
  })

  it('should refuse a view past the size, keeping nothing', async () => {
    state.save.mockClear()
    const params = { state: { text: 'x'.repeat(17 * 1024) } }

    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 6, method: 'studio/state/set', params }, tools)).toMatchObject({
      id: 6,
      error: { code: -32602 },
    })
    expect(state.save).not.toHaveBeenCalled()
  })

  it("should make a screen's call to the API through the relay", async () => {
    const params = { method: 'GET', path: 'tickets/' }

    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 4, method: 'studio/request', params }, tools)).toEqual({
      jsonrpc: '2.0',
      id: 4,
      result: 'relayed',
    })
    expect(relay).toHaveBeenCalledWith(4, params)
  })

  it('should say a request it does not serve is not found, and leave notifications unanswered', async () => {
    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 'x', method: 'tools/call' }, tools)).toMatchObject({
      id: 'x',
      error: { code: -32601 },
    })
    expect(await bridgeAnswer({ jsonrpc: '2.0', method: 'ui/notifications/initialized' }, tools)).toBeNull()
  })

  it('should tell the screen its new context as a notification', () => {
    expect(contextChanged(context)).toEqual({
      jsonrpc: '2.0',
      method: 'ui/notifications/host-context-changed',
      params: context,
    })
  })
})
