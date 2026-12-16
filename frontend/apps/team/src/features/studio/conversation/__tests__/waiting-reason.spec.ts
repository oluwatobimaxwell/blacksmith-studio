import { describe, expect, it } from 'vitest'
import type { ActiveRun } from '@/api/hooks/tasks'
import { waitingReason } from '../utils/waiting-reason'
import { run } from '../../__tests__/fixtures'

const other = (over: Partial<ActiveRun> = {}): ActiveRun => ({
  runId: 'r2',
  taskId: 'other',
  sprintId: 's1',
  taskCode: 'TFNFIO-002',
  taskTitle: 'A half-finished form',
  agentSlug: 'maya',
  kind: 'implement',
  state: 'running',
  ownerId: null,
  ownerName: '',
  sandboxState: 'ready',
  conversationId: null,
  since: null,
  ...over,
})

const queued = run('a', { state: 'queued', agent_slug: 'maya', message: '' })

describe('waitingReason', () => {
  it('should name the ticket the teammate is finishing first', () => {
    expect(waitingReason({ run: queued, taskId: 'mine', others: [other()], teammateName: 'Maya' })).toBe(
      'Maya is finishing TFNFIO-002 first. It starts as soon as there is room to run it.',
    )
  })

  it('should fall back to what the run said', () => {
    const busy = { ...queued, message: 'Waiting for the checkout to be free.' }

    expect(waitingReason({ run: busy, taskId: 'mine', others: [], teammateName: 'Maya' })).toBe(
      'Waiting for the checkout to be free.',
    )
  })

  it('should say nothing about a run that is not waiting', () => {
    expect(
      waitingReason({ run: run('b', { state: 'running' }), taskId: 'mine', others: [other()], teammateName: 'Maya' }),
    ).toBeNull()
  })
})
