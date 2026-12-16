import { describe, expect, it } from 'vitest'
import type { TaskMessage } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskWorkEvent } from '../types'
import { liveMessages } from '../utils/live-messages'

function message(id: string, created_at: string, over: Partial<TaskMessage> = {}): TaskMessage {
  return { id, created_at, body: id, to_agent_slug: 'tunde', delivered_at: null, ...over } as TaskMessage
}

const announced = (m: TaskMessage, task_id = 't1') =>
  ({ data: { action: 'message', task_id, message: m } }) as ChannelMessage<TaskWorkEvent>

describe('liveMessages', () => {
  it('should add a message the socket announced, in order', () => {
    const db = [message('a', '10:00')]

    expect(liveMessages([announced(message('b', '10:05'))], { task_id: 't1' }, db).map((m) => m.id)).toEqual(['a', 'b'])
  })

  it('should take the delivered copy of a message it already holds', () => {
    const db = [message('a', '10:00')]

    const [a] = liveMessages([announced(message('a', '10:00', { delivered_at: '10:01' }))], { task_id: 't1' }, db)

    expect(a?.delivered_at).toBe('10:01')
  })

  it('should not let an older announcement undo a delivery', () => {
    const db = [message('a', '10:00', { delivered_at: '10:01' })]

    const [a] = liveMessages([announced(message('a', '10:00'))], { task_id: 't1' }, db)

    expect(a?.delivered_at).toBe('10:01')
  })

  it('should ignore another ticket', () => {
    expect(liveMessages([announced(message('z', '10:00'), 't2')], { task_id: 't1' }, [])).toEqual([])
  })
})
