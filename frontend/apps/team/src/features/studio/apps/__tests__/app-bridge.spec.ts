import { describe, expect, it } from 'vitest'
import {
  APP_BRIDGE_PROTOCOL,
  bridgeReply,
  contextChanged,
  rpcMessageOf,
  type AppHostContext,
} from '../utils/app-bridge'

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

describe('app bridge', () => {
  it('should read only JSON-RPC messages that name a method', () => {
    expect(rpcMessageOf({ jsonrpc: '2.0', id: 1, method: 'ui/initialize' })).not.toBeNull()
    expect(rpcMessageOf({ type: 'canvas:height' })).toBeNull()
    expect(rpcMessageOf({ jsonrpc: '2.0', id: 1, result: {} })).toBeNull()
    expect(rpcMessageOf('hello')).toBeNull()
  })

  it('should answer initialize with the protocol and where the screen is open', () => {
    const reply = bridgeReply({ jsonrpc: '2.0', id: 3, method: 'ui/initialize' }, context)

    expect(reply).toMatchObject({
      jsonrpc: '2.0',
      id: 3,
      result: { protocolVersion: APP_BRIDGE_PROTOCOL, hostContext: context },
    })
  })

  it('should say a request it does not serve is not found, and leave notifications unanswered', () => {
    expect(bridgeReply({ jsonrpc: '2.0', id: 'x', method: 'tools/call' }, context)).toMatchObject({
      id: 'x',
      error: { code: -32601 },
    })
    expect(bridgeReply({ jsonrpc: '2.0', method: 'ui/notifications/initialized' }, context)).toBeNull()
  })

  it('should tell the screen its new context as a notification', () => {
    expect(contextChanged(context)).toEqual({
      jsonrpc: '2.0',
      method: 'ui/notifications/host-context-changed',
      params: context,
    })
  })
})
