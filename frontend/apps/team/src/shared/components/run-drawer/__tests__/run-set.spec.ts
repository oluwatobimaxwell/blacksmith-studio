import { describe, expect, it } from 'vitest'
import type { ActiveRun } from '@/api/hooks/tasks'
import { RunSet } from '../run-set'
import { runStateCopy } from '@blacksmith/common/task-runs'

function run(over: Partial<ActiveRun> = {}): ActiveRun {
  return {
    runId: 'r1',
    taskId: 't1',
    sprintId: 's1',
    taskCode: 'TXN-001',
    taskTitle: 'A ticket',
    agentSlug: 'tunde',
    kind: 'implement',
    state: 'running',
    ownerId: null,
    ownerName: '',
    sandboxState: 'ready',
    conversationId: null,
    since: 1_700_000_000,
    ...over,
  }
}

describe('RunSet', () => {
  it('should lead with a teammate who is actually working', () => {
    // A queued run is real work that has not started. Naming it in
    // the bar over one underway tells the reader less.
    const set = new RunSet([run({ runId: 'r1', state: 'queued' }), run({ runId: 'r2', state: 'running' })])

    expect(set.head?.runId).toBe('r2')
    expect(set.rows.map((r) => r.runId)).toEqual(['r2', 'r1'])
  })

  it('should say when everything is still waiting', () => {
    const set = new RunSet([run({ state: 'queued' })])

    expect(set.isWaiting).toBe(true)
  })

  it('should show runs by different agents as the one agent', () => {
    const set = new RunSet([run({ runId: 'r1' }), run({ runId: 'r2', agentSlug: 'maya' })])

    expect(set.title).toBe('The agent is working on 2 tickets')
  })

  it('should not leave a count behind when the last one finishes', () => {
    // The drawer stays mounted for the project and outlives the runs
    // it lists.
    expect(new RunSet([]).title).toBe('Nobody is working right now')
  })

  it('should find the run on a ticket, and admit when there is none', () => {
    const set = new RunSet([run({ taskId: 't7' })])

    expect(set.forTask('t7')?.taskId).toBe('t7')
    expect(set.forTask('t9')).toBeNull()
    expect(set.forTask(null)).toBeNull()
  })

  it("should find a ticket's run for the task marks too", () => {
    const set = new RunSet([run({ taskId: 't7', state: 'queued' })])

    expect(set.onTask('t7')?.state).toBe('queued')
    expect(set.onTask('t9')).toBeNull()
  })
})

describe('runStateCopy', () => {
  it('should not call a container starting up "working"', () => {
    // A run reads `running` from the moment a worker picks it up, and
    // the first half minute of that is a sandbox coming up.
    expect(runStateCopy(run({ sandboxState: 'pending' })).short).toBe('Starting')
  })

  it('should say working once the sandbox is up', () => {
    expect(runStateCopy(run({ sandboxState: 'ready' })).short).toBe('Working')
  })

  it('should say queued before a worker has it', () => {
    expect(runStateCopy(run({ state: 'queued', sandboxState: '' })).short).toBe('Queued')
  })
})

describe('RunSet, the agent on several tickets', () => {
  const twoOfTunde = () =>
    new RunSet([run({ runId: 'r1', taskId: 't1' }), run({ runId: 'r2', taskId: 't2', taskCode: 'TXN-002' })])

  it('should say how many tickets they are on', () => {
    const set = twoOfTunde()

    expect(set.workingLine('Tunde')).toBe('Tunde is working on 2 tickets')
    expect(set.title).toBe('The agent is working on 2 tickets')
  })

  it('should name the one agent across every ticket', () => {
    const set = new RunSet([
      run({ runId: 'r1' }),
      run({ runId: 'r2', taskId: 't2' }),
      run({ runId: 'r3', taskId: 't3', agentSlug: 'maya' }),
    ])

    expect(set.workingLine('Tunde')).toBe('Tunde is working on 3 tickets')
  })

  it('should name the one ticket of the one teammate', () => {
    expect(new RunSet([run()]).workingLine('Tunde')).toBe('Tunde is working on TXN-001')
  })
})
