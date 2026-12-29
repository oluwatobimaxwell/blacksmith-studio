import { describe, expect, it } from 'vitest'
import { buildSettledTimeline } from '../utils/build-timeline'
import { keepUnchanged } from '../utils/keep-unchanged'
import type { TurnItem } from '../utils/timeline-types'
import { withLiveTyping } from '../utils/with-live-typing'
import { message, run } from '../../__tests__/fixtures'

const step = (seq: number, line: string) => ({ seq, line, kind: 'step', at: `2026-09-24T10:0${seq}:00Z` })

const done = run('a', { steps: [step(1, 'Read the form')] })
const live = (steps: unknown[]) =>
  run('b', {
    state: 'running',
    ended_at: null,
    created_at: '2026-09-24T11:00:00Z',
    started_at: '2026-09-24T11:00:05Z',
    steps,
  })

const build = (runs: ReturnType<typeof run>[], messages = [message('m1', '2026-09-24T10:30:00Z')]) =>
  buildSettledTimeline({ runs, messages })

describe('keepUnchanged', () => {
  it('should keep every entry a new step did not touch, and replace the turn that grew', () => {
    const before = keepUnchanged(null, build([done, live([step(1, 'Open the page')])]))
    const after = keepUnchanged(before, build([done, live([step(1, 'Open the page'), step(2, 'Save it')])]))

    const grew = after.findIndex((item) => item.type === 'turn' && item.sourceId === 'b')
    after.forEach((item, index) => {
      if (index === grew) expect(item).not.toBe(before[index])
      else expect(item).toBe(before[index])
    })
  })

  it('should keep a turn whose suggestion, planning and skill read the same, built afresh', () => {
    const turn = (suggestion: string): TurnItem => ({
      type: 'turn',
      id: 't1',
      sourceId: 'a',
      speaker: 'teammate',
      status: 'idle',
      isLive: true,
      at: '2026-09-24T10:00:00Z',
      isLatest: true,
      blocks: [
        { type: 'skill', id: 's', name: 'review' },
        { type: 'planning', id: 'p', isOn: false },
        { type: 'suggestion', id: 'g', text: suggestion },
      ],
    })
    const before = keepUnchanged(null, [turn('Ship it')])

    expect(keepUnchanged(before, [turn('Ship it')])).toBe(before)
    expect(keepUnchanged(before, [turn('Test it')])[0]).not.toBe(before[0])
  })

  it('should answer the list already drawn when nothing changed', () => {
    const before = keepUnchanged(null, build([done]))

    expect(keepUnchanged(before, build([done]))).toBe(before)
  })
})

describe('withLiveTyping', () => {
  it('should put what is being typed on the newest turn and leave the rest as it was', () => {
    const settled = build([done, live([step(1, 'Open the page')])], [])
    const typed = withLiveTyping(settled, [done, live([])], { b: 'Checking the' })

    expect(typed.slice(0, -1)).toEqual(settled.slice(0, -1))
    typed.slice(0, -1).forEach((item, index) => expect(item).toBe(settled[index]))
    const last = typed[typed.length - 1]!
    expect(last.type === 'turn' && last.blocks.at(-1)).toMatchObject({
      type: 'prose',
      text: 'Checking the',
      isTyping: true,
    })
  })

  it('should leave the conversation itself alone when nobody is typing', () => {
    const settled = build([done])

    expect(withLiveTyping(settled, [done], {})).toBe(settled)
  })
})
