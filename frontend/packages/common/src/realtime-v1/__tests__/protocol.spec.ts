import { describe, expect, it } from 'vitest'
import { readFrame } from '../protocol'

/**
 * The frame reader is the only thing standing between the server and a
 * reducer. Every hook used to do `JSON.parse(...) as SomeInterface`,
 * which checks nothing — a malformed frame arrived as a well-typed
 * lie. These pin the cases that cast could not catch.
 */
describe('readFrame', () => {
  it('should read a reply as a reply', () => {
    const frame = readFrame(
      JSON.stringify({
        action: 'subscribe',
        request_id: 7,
        response_status: 200,
        errors: [],
        data: { stream: 'project' },
      }),
    )

    expect(frame?.kind).toBe('reply')
    expect(frame?.kind === 'reply' && frame.reply.request_id).toBe(7)
  })

  it('should read a push as an event', () => {
    const frame = readFrame(
      JSON.stringify({
        type: 'pr_review.started',
        project_id: 'p1',
        pr_number: 3,
      }),
    )

    expect(frame?.kind).toBe('event')
    expect(frame?.kind === 'event' && frame.event.type).toBe('pr_review.started')
  })

  it('should keep an event flat so existing handlers still read it', () => {
    const frame = readFrame(
      JSON.stringify({
        type: 'sprint.event',
        task_id: 't1',
        action: 'moved',
      }),
    )

    // The payload sits alongside `type` rather than nested — the shape
    // every handler already expects.
    expect(frame?.kind === 'event' && frame.event).toMatchObject({
      task_id: 't1',
      action: 'moved',
    })
  })

  it('should reject malformed json rather than throw', () => {
    expect(readFrame('{ not json')).toBeNull()
  })

  it('should reject a frame that is neither shape', () => {
    // No `type`, no `request_id` — nothing downstream could route it.
    expect(readFrame(JSON.stringify({ hello: 'world' }))).toBeNull()
  })

  it('should reject a binary frame', () => {
    // Audio belongs on the voice socket; this one is JSON only.
    expect(readFrame(new ArrayBuffer(8))).toBeNull()
  })
})
