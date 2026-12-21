import { describe, expect, it, vi } from 'vitest'
import { BRIDGE_PROTOCOL, type HostContext } from '@blacksmith/apps-sdk/protocol'
import { contextChanged, isRpcMessage } from '../utils/app-bridge'
import { appCardAnswer } from '../utils/app-card'
import { bridgeAnswer } from '../utils/bridge-answer'

const context: HostContext = {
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
const callTool = vi.fn(async (id: string | number) => ({ jsonrpc: '2.0', id, result: 'called' }))
const message = vi.fn((id: string | number) => ({ jsonrpc: '2.0', id, result: {} }))
const answers = { 'studio/request': relay, 'tools/call': callTool, 'ui/message': message }
const tools = { context, state, answers }

describe('app bridge', () => {
  it('should read only JSON-RPC messages that name a method', () => {
    expect(isRpcMessage({ jsonrpc: '2.0', id: 1, method: 'ui/initialize' })).toBe(true)
    expect(isRpcMessage({ type: 'canvas:height' })).toBe(false)
    expect(isRpcMessage({ jsonrpc: '2.0', id: 1, result: {} })).toBe(false)
    expect(isRpcMessage('hello')).toBe(false)
  })

  it('should answer initialize with the protocol and where the screen is open', async () => {
    const reply = await bridgeAnswer({ jsonrpc: '2.0', id: 3, method: 'ui/initialize' }, tools)

    expect(reply).toMatchObject({
      jsonrpc: '2.0',
      id: 3,
      result: {
        protocolVersion: BRIDGE_PROTOCOL,
        hostContext: context,
        hostCapabilities: { serverTools: {}, message: {}, studio: { request: true, state: true, card: false } },
        studio: { state: { tab: 'roadmap' } },
      },
    })
  })

  it('should offer only what the host serves, and refuse the rest', async () => {
    const bare = { context, answers: { 'studio/request': relay } }

    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 12, method: 'ui/initialize' }, bare)).toMatchObject({
      result: { hostCapabilities: { studio: { request: true, state: false, card: false } }, studio: { state: null } },
    })
    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 13, method: 'ui/message', params: {} }, bare)).toMatchObject({
      error: { code: -32601 },
    })
    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 14, method: 'studio/state/set', params: {} }, bare)).toMatchObject({
      error: { code: -32601 },
    })
  })

  it("should offer Studio's pick script only where the host gives one", async () => {
    const editing = { ...tools, pickScript: 'https://studio.test/snip.js' }

    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 15, method: 'ui/initialize' }, editing)).toMatchObject({
      result: { hostCapabilities: { studio: { pick: 'https://studio.test/snip.js' } } },
    })
    const plain = (await bridgeAnswer({ jsonrpc: '2.0', id: 16, method: 'ui/initialize' }, tools)) as {
      result: { hostCapabilities: { studio: object } }
    }
    expect(plain.result.hostCapabilities.studio).not.toHaveProperty('pick')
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

  it("should keep the route a tab's screen is on, refusing one that is not a path, and offer it only in a tab", async () => {
    const keepRoute = vi.fn()
    const tab = { ...tools, keepRoute }

    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 20, method: 'ui/initialize' }, tab)).toMatchObject({
      result: { hostCapabilities: { studio: { route: true } } },
    })
    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 21, method: 'ui/initialize' }, tools)).toMatchObject({
      result: { hostCapabilities: { studio: { route: false } } },
    })
    const kept = await bridgeAnswer(
      { jsonrpc: '2.0', id: 22, method: 'studio/route/set', params: { route: '/t/1' } },
      tab,
    )
    const refused = await bridgeAnswer(
      { jsonrpc: '2.0', id: 23, method: 'studio/route/set', params: { route: 't' } },
      tab,
    )

    expect(kept).toEqual({ jsonrpc: '2.0', id: 22, result: {} })
    expect(refused).toMatchObject({ error: { code: -32602 } })
    expect(keepRoute.mock.calls).toEqual([['/t/1']])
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

  it("should pass a screen's tool call and message on to Studio's handlers", async () => {
    const call = { name: 'move_plan', arguments: {} }
    const said = { role: 'user', content: [{ type: 'text', text: 'Plan Q2' }] }

    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 8, method: 'tools/call', params: call }, tools)).toMatchObject({
      result: 'called',
    })
    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 9, method: 'ui/message', params: said }, tools)).toMatchObject({
      result: {},
    })
    expect(callTool).toHaveBeenCalledWith(8, call)
    expect(message).toHaveBeenCalledWith(9, said)
  })

  it("should take a card only from a card's picker", async () => {
    const onCard = vi.fn()
    const picked = { title: 'Q2 launch', text: 'Ship by June.' }
    const picker = { context, answers: { 'studio/card': appCardAnswer(onCard) } }

    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 10, method: 'studio/card', params: picked }, tools)).toMatchObject({
      error: { code: -32601 },
    })
    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 11, method: 'studio/card', params: picked }, picker)).toMatchObject(
      {
        result: {},
      },
    )
    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 12, method: 'studio/card', params: {} }, picker)).toMatchObject({
      error: { code: -32602 },
    })
    expect(onCard).toHaveBeenCalledWith(picked)
    expect(onCard).toHaveBeenCalledTimes(1)
  })

  it('should say a request it does not serve is not found, and leave notifications unanswered', async () => {
    expect(await bridgeAnswer({ jsonrpc: '2.0', id: 'x', method: 'resources/read' }, tools)).toMatchObject({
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
