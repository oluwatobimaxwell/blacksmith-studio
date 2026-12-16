import { describe, expect, it } from 'vitest'
import { readFrame } from '../protocol'

describe('readFrame', () => {
  it('should read each frame the server sends', () => {
    expect(readFrame('{"type":"ready","channels":["user:7"]}')).toEqual({ type: 'ready', channels: ['user:7'] })
    expect(readFrame('{"type":"ok","ref":"1","channel":"conv:c1"}')).toMatchObject({ type: 'ok', ref: '1' })
    expect(readFrame('{"type":"error","ref":null,"detail":"unknown type"}')).toMatchObject({ detail: 'unknown type' })
    expect(
      readFrame('{"type":"message","channel":"conv:c1","event":"conversation","data":{"on":true},"sender":7}'),
    ).toEqual({ type: 'message', channel: 'conv:c1', event: 'conversation', data: { on: true }, sender: 7 })
  })

  it('should return null for anything it does not understand', () => {
    const unknownEvent = '{"type":"message","channel":"c","event":"gossip","data":null,"sender":null}'
    for (const raw of ['not json', '{"type":"shout"}', '{"type":"message","channel":"c"}', unknownEvent, 42, null]) {
      expect(readFrame(raw)).toBeNull()
    }
  })
})
