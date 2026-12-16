import { describe, expect, it } from 'vitest'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskTypingEvent } from '../types'
import { liveTyping } from '../utils/live-typing'

function typing(runId: string, text: string, taskId = 't1'): ChannelMessage<TaskTypingEvent> {
  return { data: { action: 'typing', run_id: runId, task_id: taskId, text } } as ChannelMessage<TaskTypingEvent>
}

describe('liveTyping', () => {
  it('should hold the latest paragraph so far for each run', () => {
    expect(liveTyping([typing('a', 'I'), typing('a', 'I will'), typing('b', 'Now')], { task_id: 't1' })).toEqual({
      a: 'I will',
      b: 'Now',
    })
  })

  it('should drop a run once its paragraph is finished', () => {
    expect(liveTyping([typing('a', 'I will'), typing('a', '')], { task_id: 't1' })).toEqual({})
  })

  it('should ignore another ticket', () => {
    expect(liveTyping([typing('a', 'I will', 't2')], { task_id: 't1' })).toEqual({})
  })
})
