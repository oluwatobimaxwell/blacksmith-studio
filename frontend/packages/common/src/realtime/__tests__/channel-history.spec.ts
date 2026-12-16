import { describe, expect, it } from 'vitest'
import { ChannelHistory } from '../channel-history'
import { EventType } from '../event-type'

const message = (channel: string, event: EventType, data: number) => ({ channel, event, data, sender: null })

describe('ChannelHistory', () => {
  it('should keep each event type apart, so a chatty one cannot push the others out', () => {
    const history = new ChannelHistory(2, {})
    history.add(message('project:p1', EventType.TaskLive, 1))
    for (const n of [1, 2, 3]) history.add(message('project:p1', EventType.TaskTyping, n))

    expect(history.of('project:p1', EventType.TaskLive).map((m) => m.data)).toEqual([1])
    expect(history.of('project:p1', EventType.TaskTyping).map((m) => m.data)).toEqual([2, 3])
  })

  it('should forget a channel once it is left', () => {
    const history = new ChannelHistory()
    history.add(message('project:p1', EventType.TaskLive, 1))

    history.forget('project:p1')

    expect(history.of('project:p1', EventType.TaskLive)).toEqual([])
  })

  it('should keep fewer of the event types whose messages are whole snapshots', () => {
    const history = new ChannelHistory(500, { [EventType.TaskLive]: 2 })
    for (const n of [1, 2, 3]) history.add(message('project:p1', EventType.TaskLive, n))
    for (const n of [1, 2, 3]) history.add(message('project:p1', EventType.Comment, n))

    expect(history.of('project:p1', EventType.TaskLive).map((m) => m.data)).toEqual([2, 3])
    expect(history.of('project:p1', EventType.Comment).map((m) => m.data)).toEqual([1, 2, 3])
  })
})
