import { describe, expect, it } from 'vitest'
import { buildTimeline, type TimelineInput } from '../utils/build-timeline'
import { message, run } from '../../__tests__/fixtures'

function build(over: Partial<TimelineInput>) {
  return buildTimeline({ runs: [], messages: [], typing: {}, ...over })
}

const types = (items: ReturnType<typeof build>) => items.map((item) => item.type)
const blocksOf = (items: ReturnType<typeof build>) => items.flatMap((item) => (item.type === 'turn' ? item.blocks : []))
const firstStep = (items: ReturnType<typeof build>) =>
  blocksOf(items).flatMap((block) => (block.type === 'work' ? block.steps : []))[0]
const sentMessage = (items: ReturnType<typeof build>) =>
  items.flatMap((item) => (item.type === 'message' ? [item.message] : []))[0]

describe('buildTimeline', () => {
  it('should keep a run of steps in one turn, prose apart from the work', () => {
    const items = build({
      runs: [
        run('a', {
          steps: [
            { seq: 1, line: 'reading `api/views.py`' },
            { seq: 2, line: 'searching for `logout`' },
            { seq: 3, line: 'I will add the redirect.', kind: 'said' },
            { seq: 4, line: 'editing `api/views.py`' },
          ],
        }),
      ],
    })

    const turn = items.find((item) => item.type === 'turn')
    expect(turn?.type === 'turn' && turn.blocks.map((block) => block.type)).toEqual(['work', 'prose', 'work'])
  })

  it('should put the developer between the steps they interrupted', () => {
    const items = build({
      runs: [
        run('a', {
          state: 'running',
          ended_at: null,
          steps: [
            { seq: 1, line: 'reading `a.py`', at: '2026-09-24T10:01:00Z' },
            { seq: 2, line: 'reading `b.py`', at: '2026-09-24T10:03:00Z' },
          ],
        }),
      ],
      messages: [message('m', '2026-09-24T10:02:00Z')],
    })

    expect(types(items)).toEqual(['turn', 'message', 'turn'])
  })

  it('should put a message before the turn that answers it', () => {
    const items = build({
      runs: [run('a', { created_at: '2026-09-24T10:00:10Z' })],
      messages: [message('m', '2026-09-24T10:00:00Z')],
    })

    expect(types(items)).toEqual(['message', 'turn'])
  })

  it('should mark a message no turn has read yet as waiting', () => {
    const [waiting, read] = build({
      messages: [
        message('m1', '2026-09-24T10:00:00Z'),
        message('m2', '2026-09-24T10:01:00Z', { delivered_at: '2026-09-24T10:01:05Z' }),
      ],
    })

    expect(waiting).toMatchObject({ type: 'message', isWaiting: true })
    expect(read).toMatchObject({ type: 'message', isWaiting: false })
  })

  it('should end the turn with what the teammate is writing right now', () => {
    const items = build({
      runs: [run('a', { state: 'running', ended_at: null, steps: [{ seq: 1, line: 'reading `a.py`' }] })],
      typing: { a: 'Half a thought' },
    })

    const turn = items.find((item) => item.type === 'turn')
    const last = turn?.type === 'turn' ? turn.blocks[turn.blocks.length - 1] : null
    expect(last).toMatchObject({ type: 'prose', text: 'Half a thought', isTyping: true })
  })

  it('should end a pull request run that succeeded on the pull request', () => {
    const items = build({ runs: [run('pr', { kind: 'pull_request', pr_number: 3 })] })

    expect(blocksOf(items).map((block) => block.type)).toEqual(['pull-request'])
  })

  it('should end a QA run that succeeded on the checklist', () => {
    const items = build({ runs: [run('q', { kind: 'qa' })] })

    expect(blocksOf(items).map((block) => block.type)).toEqual(['qa-checklist'])
  })

  it('should say how a turn that did not finish ended', () => {
    expect(blocksOf(build({ runs: [run('a', { state: 'failed' })] })).map((block) => block.type)).toEqual(['outcome'])
    expect(blocksOf(build({ runs: [run('a', { state: 'cancelled' })] })).map((block) => block.type)).toEqual([
      'outcome',
    ])
  })

  it('should add nothing to a turn that ended well, changes or none', () => {
    expect(blocksOf(build({ runs: [run('a', { state: 'succeeded' })] }))).toEqual([])
    expect(blocksOf(build({ runs: [run('a', { state: 'no_change' })] }))).toEqual([])
  })

  it('should put a proposed change where the turn proposed it, not after the turns that came later', () => {
    const steps = [
      { seq: 1, line: 'reading `a.py`', at: '2026-09-24T10:01:00Z' },
      { seq: 2, line: 'I changed the hosts.', kind: 'said' as const, at: '2026-09-24T10:03:00Z' },
    ]
    const items = build({
      runs: [run('a', { steps }), run('b', { created_at: '2026-09-24T10:10:00Z' })],
      proposals: [{ id: 'p', run_id: 'a', created_at: '2026-09-24T10:02:00Z' } as never],
    })

    const [first, second] = items.filter((item) => item.type === 'turn')
    expect(first?.type === 'turn' && first.blocks.map((block) => block.type)).toEqual(['work', 'proposal', 'prose'])
    expect(second?.type === 'turn' && second.blocks).toEqual([])
  })

  it('should leave out a change proposed outside any turn', () => {
    const items = build({
      runs: [run('a')],
      proposals: [{ id: 'p', run_id: null, created_at: '2026-09-24T10:02:00Z' } as never],
    })

    expect(blocksOf(items).some((block) => block.type === 'proposal')).toBe(false)
  })

  it('should read a run and a message that did not change into the same step and message the next time round', () => {
    const runs = [run('a', { steps: [{ seq: 1, line: 'reading `a.py`' }] })]
    const messages = [message('m', '2026-09-24T10:00:00Z')]

    const [first, second] = [build({ runs, messages }), build({ runs, messages })]

    expect(firstStep(second)).toBe(firstStep(first))
    expect(sentMessage(second)).toBe(sentMessage(first))
  })
})
