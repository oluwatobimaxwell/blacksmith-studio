import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { flowDrop } from '../flow-drop'

const task = (fields: Partial<Task>) => ({ status: 'design', pull_request_status: null, ...fields }) as Task

describe('flowDrop', () => {
  it('should hand a ticket to a new chat only when it is pulled from Design into Build', () => {
    expect(flowDrop(task({ status: 'design' }), 'build')).toBe('pull')
    expect(flowDrop(task({ status: 'test' }), 'build')).toBe('move')
    expect(flowDrop(task({ status: 'deploy' }), 'build')).toBe('move')
  })

  it('should finish a ticket through the completion flow unless its pull request is still open', () => {
    expect(flowDrop(task({ status: 'deploy' }), 'done')).toBe('done')
    expect(flowDrop(task({ status: 'deploy', pull_request_status: 'merged' }), 'done')).toBe('done')
    expect(flowDrop(task({ status: 'deploy', pull_request_status: 'open' }), 'done')).toBe('merge')
  })

  it('should do nothing when the card is dropped back on its own column', () => {
    expect(flowDrop(task({ status: 'test' }), 'test')).toBeNull()
  })
})
