import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { flowDrop } from '../flow-drop'

const task = (fields: Partial<Task>) => ({ status: 'specs', pull_request_status: null, ...fields }) as Task

describe('flowDrop', () => {
  it('should hand a ticket to a new chat only when it is pulled from Specs into Build', () => {
    expect(flowDrop(task({ status: 'specs' }), 'build')).toBe('pull')
    expect(flowDrop(task({ status: 'test' }), 'build')).toBe('move')
    expect(flowDrop(task({ status: 'deploy' }), 'build')).toBe('move')
  })

  it('should approve a ticket dropped into Done', () => {
    expect(flowDrop(task({ status: 'deploy' }), 'done')).toBe('approve')
    expect(flowDrop(task({ status: 'deploy', pull_request_status: 'open' }), 'done')).toBe('approve')
  })

  it('should do nothing when the card is dropped back on its own column', () => {
    expect(flowDrop(task({ status: 'test' }), 'test')).toBeNull()
  })
})
