import { describe, expect, it } from 'vitest'
import type { FlowAsked } from '@blacksmith/api'
import { withSubAgents } from '../with-sub-agents'
import { subAgentStatus } from '../sub-agent-state'
import type { SubAgentItem, TimelineItem, TurnItem } from '../timeline-types'

const flow: FlowAsked = { stage: 'test', agent: 'farah', role: 'tester', asked: "Run the ticket's test cases." }

const message = (id: string, extra: Partial<{ flow: FlowAsked | null; runId: string | null }> = {}) =>
  ({
    type: 'message',
    id,
    isWaiting: false,
    message: {
      id,
      authorId: 1,
      authorName: 'Tobi',
      body: 'Run them.',
      attachments: [],
      sentAt: '2026-12-27T10:00:00Z',
      flow: null,
      runId: null,
      ...extra,
    },
  }) as TimelineItem

const turn = (id: string, sourceId: string, extra: Partial<TurnItem> = {}) =>
  ({
    type: 'turn',
    id,
    sourceId,
    at: '2026-12-27T10:01:00Z',
    isLatest: false,
    status: 'idle',
    blocks: [],
    ...extra,
  }) as unknown as TurnItem

describe('withSubAgents', () => {
  it("should fold a stage agent's turns into one entry under what Flow asked it", () => {
    const items = withSubAgents([message('m1', { flow, runId: 'r1' }), turn('t1', 'r1'), turn('t2', 'r1')])

    expect(items).toHaveLength(1)
    const [item] = items as SubAgentItem[]
    expect(item!.type).toBe('sub-agent')
    expect(item!.turns.map((each) => each.id)).toEqual(['t1', 't2'])
  })

  it('should leave the turns of another run in the chat', () => {
    const items = withSubAgents([message('m1', { flow, runId: 'r1' }), turn('t1', 'r1'), turn('t2', 'r2')])

    expect(items.map((each) => each.type)).toEqual(['sub-agent', 'turn'])
  })

  it('should give a brief no run has read yet the next turn', () => {
    const [item] = withSubAgents([message('m1', { flow }), turn('t1', 'r1')]) as SubAgentItem[]

    expect(item!.runId).toBe('r1')
    expect(item!.turns).toHaveLength(1)
  })

  it("should keep Flow telling the chat's own agent as a message", () => {
    const items = withSubAgents([message('m1', { flow: { ...flow, reports: true } }), turn('t1', 'r1')])

    expect(items.map((each) => each.type)).toEqual(['message', 'turn'])
  })

  it('should stop folding at the next thing someone says', () => {
    const items = withSubAgents([message('m1', { flow, runId: 'r1' }), message('m2'), turn('t1', 'r1')])

    expect(items.map((each) => each.type)).toEqual(['sub-agent', 'message', 'turn'])
  })

  it('should carry the part on, under the message, when its agent answers the person', () => {
    const items = withSubAgents([
      message('m1', { flow, runId: 'r1' }),
      turn('t1', 'r1', { stagePart: 'tester' }),
      message('m2'),
      turn('t2', 'r1', { stagePart: 'tester' }),
      turn('t3', 'r1', { stagePart: 'tester' }),
    ])

    expect(items.map((each) => each.type)).toEqual(['sub-agent', 'message', 'sub-agent'])
    const carried = items[2] as SubAgentItem
    expect(carried.flow).toEqual(flow)
    expect(carried.brief).toBe('')
    expect(carried.turns.map((each) => each.id)).toEqual(['t2', 't3'])
  })

  it("should leave the chat's own agent answering the person in the chat", () => {
    const items = withSubAgents([
      message('m1', { flow, runId: 'r1' }),
      message('m2'),
      turn('t2', 'r2', { stagePart: '' }),
    ])

    expect(items.map((each) => each.type)).toEqual(['sub-agent', 'message', 'turn'])
  })
})

describe('subAgentStatus', () => {
  const item = (turns: TurnItem[]) => ({ turns }) as SubAgentItem

  it('should be starting before any turn', () => {
    expect(subAgentStatus(item([]))).toBe('starting')
  })

  it('should be working while its latest turn is under way', () => {
    expect(subAgentStatus(item([turn('t1', 'r1', { isLatest: true, status: 'replying' })]))).toBe('working')
  })

  it('should be done once its turn has settled', () => {
    expect(subAgentStatus(item([turn('t1', 'r1')]))).toBe('done')
  })
})
