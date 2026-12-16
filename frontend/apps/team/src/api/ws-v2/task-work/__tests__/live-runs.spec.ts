import { describe, expect, it } from 'vitest'
import type { TaskRun } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskWorkEvent } from '../types'
import { LiveRunsTracker, liveRuns } from '../utils/live-runs'

const run = (id: string, state: string, created_at: string, steps: object[] = []) =>
  ({ id, kind: 'implement', state, created_at, steps }) as unknown as TaskRun

const message = (data: TaskWorkEvent): ChannelMessage<TaskWorkEvent> => ({
  channel: 'project:p1',
  event: 'task_work',
  data,
  sender: null,
})

const moved = (r: TaskRun, task_id = 't1') => message({ action: 'moved', task_id, run: r })
const step = (run_id: string, seq: number, line: string) =>
  message({ action: 'step', run_id, task_id: 't1', seq, line })

const states = (runs: TaskRun[]) => runs.map((r) => `${r.id}:${r.state}`)

describe('liveRuns', () => {
  it('should be the database runs while the socket has said nothing', () => {
    const db = [run('a', 'succeeded', '10:00'), run('b', 'running', '10:05')]

    expect(liveRuns([], { task_id: 't1' }, db)).toEqual(db)
  })

  it('should move a run on, and add a step the database has not returned yet', () => {
    const db = [run('a', 'running', '10:00')]
    const messages = [moved(run('a', 'succeeded', '10:00')), moved(run('b', 'queued', '10:05'))]

    expect(states(liveRuns(messages, { task_id: 't1' }, db))).toEqual(['a:succeeded', 'b:queued'])
  })

  it('should keep the copy further along when the two disagree', () => {
    // The database was read after an older message arrived.
    const db = [run('a', 'succeeded', '10:00')]

    expect(states(liveRuns([moved(run('a', 'running', '10:00'))], { task_id: 't1' }, db))).toEqual(['a:succeeded'])
  })

  it('should add each line to the run it belongs to', () => {
    const db = [run('a', 'running', '10:00', [{ seq: 1, line: 'one' }]), run('b', 'queued', '10:05')]

    const [a, b] = liveRuns([step('a', 2, 'two')], { task_id: 't1' }, db)

    expect(a?.steps).toEqual([
      { seq: 1, line: 'one', kind: 'step', at: null, ref: '' },
      { seq: 2, line: 'two', kind: 'step', at: null, ref: '' },
    ])
    expect(b?.steps).toEqual([])
  })

  it('should keep what the agent said apart from what it did', () => {
    const said = {
      ...step('a', 2, 'I will reuse the hook.'),
      data: { ...step('a', 2, 'I will reuse the hook.').data, kind: 'said' as const },
    }

    const [a] = liveRuns([said], { task_id: 't1' }, [run('a', 'running', '10:00')])

    expect(a?.steps).toEqual([{ seq: 2, line: 'I will reuse the hook.', kind: 'said', at: null, ref: '' }])
  })

  it('should ignore another ticket', () => {
    expect(liveRuns([moved(run('z', 'running', '10:00'), 't2')], { task_id: 't1' }, [])).toEqual([])
  })
})

describe('LiveRunsTracker', () => {
  const lines = (r: TaskRun | undefined) => (r?.steps as { line: string }[]).map((each) => each.line)

  it('should fold in only what arrived since the last read, and keep the runs it had when nothing did', () => {
    const tracker = new LiveRunsTracker()
    const db = [run('a', 'running', '10:00')]
    const first = [step('a', 1, 'one')]
    const read = tracker.read(first, { task_id: 't1' }, db)

    expect(tracker.read(first, { task_id: 't1' }, db)).toBe(read)
    expect(lines(tracker.read([...first, step('a', 2, 'two')], { task_id: 't1' }, db)[0])).toEqual(['one', 'two'])
  })

  it('should keep a step on its run when a fresher copy of the run replaces it', () => {
    const tracker = new LiveRunsTracker()
    const db = [run('a', 'running', '10:00')]
    const buffer = [step('a', 1, 'one')]
    tracker.read(buffer, { task_id: 't1' }, db)

    const [a] = tracker.read([...buffer, moved(run('a', 'succeeded', '10:00'))], { task_id: 't1' }, db)

    expect(a?.state).toBe('succeeded')
    expect(lines(a)).toEqual(['one'])
  })

  it('should start again from a new database read', () => {
    const tracker = new LiveRunsTracker()
    tracker.read([step('a', 1, 'one')], { task_id: 't1' }, [run('a', 'running', '10:00')])

    const [a] = tracker.read([step('a', 1, 'one')], { task_id: 't1' }, [
      run('a', 'succeeded', '10:00', [{ seq: 1, line: 'one' }]),
    ])

    expect(a?.state).toBe('succeeded')
    expect(lines(a)).toEqual(['one'])
  })
})
