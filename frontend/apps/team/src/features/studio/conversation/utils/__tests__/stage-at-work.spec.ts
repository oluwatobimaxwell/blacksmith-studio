import { describe, expect, it } from 'vitest'
import type { FlowAsked, FlowTicketMove } from '@blacksmith/api'
import { stageAtWork } from '../stage-at-work'
import type { SubAgentItem, TimelineItem, ToolStep, TurnItem } from '../timeline-types'

const flow: FlowAsked = { stage: 'test', agent: 'farah', role: 'tester', asked: "Run the ticket's test cases." }

const step = (id: string, kind: ToolStep['kind'], line: string) =>
  ({ id, runId: 'r1', seq: 1, line, kind, action: line, target: null, at: null, ref: '' }) as ToolStep

const turn = (id: string, extra: Partial<TurnItem> = {}) =>
  ({
    type: 'turn',
    id,
    sourceId: 'r1',
    at: '2027-01-01T07:15:00Z',
    isLatest: true,
    status: 'replying',
    blocks: [],
    ...extra,
  }) as unknown as TurnItem

const part = (turns: TurnItem[]): SubAgentItem => ({
  type: 'sub-agent',
  id: 'sub-agent:m1',
  flow,
  brief: 'Run them.',
  at: '2027-01-01T07:14:00Z',
  runId: 'r1',
  turns,
})

const moved = (to: string, running = true, runs?: object[], stopped = ''): TimelineItem => ({
  type: 'flow-move',
  id: `move:${to}`,
  move: {
    id: `move-${to}`,
    task_id: 't1',
    task_code: 'BACKLOG-010',
    from_status: 'review',
    to_status: to,
    at: '2027-01-01T07:13:00Z',
    by_name: '',
    stopped,
    runs: runs ?? [{ action: 'RunTestAgent', status: running ? 'running' : 'done', chat_id: 'c1' }],
  } as unknown as FlowTicketMove,
})

const message = (id: string): TimelineItem =>
  ({ type: 'message', id, isWaiting: false, message: { id, body: 'Pause here.' } }) as unknown as TimelineItem

describe('stageAtWork', () => {
  it('should show the stage agent at work with what it did and is on now', () => {
    const work = {
      type: 'work',
      id: 'w1',
      steps: [step('s1', 'read', 'reading a.ts'), step('s2', 'command', 'running npx vitest run')],
    }
    const stage = stageAtWork([moved('test'), part([turn('t1', { blocks: [work] as TurnItem['blocks'] })])])

    expect(stage).toMatchObject({ state: 'working', taskCode: 'BACKLOG-010' })
    expect(stage!.summary).toBe('Read 1 file, ran 1 command')
    expect(stage!.now).not.toBe('')
  })

  it('should name the move that asked it, and say when its turn has not started', () => {
    const queued = stageAtWork([moved('test'), part([turn('t1', { status: 'queued' })])])

    expect(queued).toMatchObject({ moveId: 'move-test', isQueued: true })
    expect(stageAtWork([moved('test'), part([turn('t1')])])!.isQueued).toBe(false)
  })

  it('should wait for the person once the agent stopped with its stage still open', () => {
    const said = { type: 'prose', id: 'p1', text: 'Paused after the popover tests.', isTyping: false }
    const stage = stageAtWork([
      moved('test'),
      part([turn('t1', { status: 'idle', blocks: [said] as TurnItem['blocks'] })]),
    ])

    expect(stage).toMatchObject({ state: 'waiting', now: 'Paused after the popover tests.' })
  })

  it('should show the part stopped, with why, once the server says it may be picked up again', () => {
    const why = 'The AI service kept failing while the tester worked, so it stopped.'
    const stage = stageAtWork([
      moved('test', false, [{ action: 'RunTestAgent', status: 'done', chat_id: 'c1' }], why),
      part([turn('t1', { status: 'idle' })]),
    ])

    expect(stage).toMatchObject({ state: 'stopped', now: why, taskId: 't1' })
  })

  it('should show the part at work again once it is picked up where it stopped', () => {
    const stage = stageAtWork([
      moved('test', false, [
        { action: 'RunTestAgent', status: 'failed', chat_id: 'c1', message: 'It stopped.' },
        { action: 'RunTestAgent', status: 'queued', chat_id: null },
      ]),
      part([turn('t1', { status: 'idle' })]),
    ])

    expect(stage?.state).toBe('working')
  })

  it("should count the stage agent's answers to the person as its work", () => {
    const stage = stageAtWork([
      moved('test'),
      part([turn('t1', { status: 'idle' })]),
      message('m2'),
      turn('t2', { sourceId: 'r2', stagePart: 'tester' }),
    ])

    expect(stage?.state).toBe('working')
  })

  it('should leave the chat own agent turns out of the stage', () => {
    const stage = stageAtWork([
      moved('test', false),
      part([turn('t1', { status: 'idle' })]),
      turn('t2', { sourceId: 'r2', stagePart: '' }),
    ])

    expect(stage).toBeNull()
  })

  it('should show nothing once the ticket moved on', () => {
    expect(stageAtWork([moved('test'), part([turn('t1')]), moved('deploy')])).toBeNull()
  })

  it('should show nothing with no stage part in the chat', () => {
    expect(stageAtWork([turn('t1')])).toBeNull()
  })

  it("should show Build's teammate at work from its own turns, though Flow sent it no brief", () => {
    const building = moved('build', true, [{ action: 'StartTeammate', status: 'running', chat_id: 'c1' }])
    const stage = stageAtWork([building, turn('t1', { stagePart: 'teammate' })])

    expect(stage?.state).toBe('working')
    expect(stage?.item.flow).toMatchObject({ stage: 'build', role: 'teammate' })
    expect(stage?.item.turns.map((item) => item.id)).toEqual(['t1'])
    expect(stage?.taskCode).toBe('BACKLOG-010')
  })

  it("should leave out Build's teammate once a later stage's agent is asked", () => {
    const building = moved('build', true, [{ action: 'StartTeammate', status: 'running', chat_id: 'c1' }])
    const stage = stageAtWork([building, turn('t0', { stagePart: 'teammate' }), moved('test'), part([turn('t1')])])

    expect(stage?.item.flow.role).toBe('tester')
  })

  it("should show no box for the chat's own turns in Build", () => {
    const building = moved('build', true, [{ action: 'StartTeammate', status: 'running', chat_id: 'c1' }])

    expect(stageAtWork([building, turn('t1', { stagePart: '' })])).toBeNull()
  })
})
