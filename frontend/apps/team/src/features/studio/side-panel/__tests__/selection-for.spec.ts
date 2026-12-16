import { describe, expect, it } from 'vitest'
import { buildTimeline } from '../../conversation/utils/build-timeline'
import { selectionFor, selectionRef } from '../utils/selection-for'
import { message, run } from '../../__tests__/fixtures'

const items = buildTimeline({
  runs: [
    run('a', {
      state: 'running',
      ended_at: null,
      steps: [
        { seq: 1, line: 'reading `a.py`' },
        { seq: 2, line: 'editing `b.py`' },
      ],
    }),
  ],
  messages: [],
  typing: {},
})

describe('selectionFor', () => {
  it('should show opened work with the steps it has now', () => {
    const work = selectionFor('work:a:1', items)

    expect(work?.type === 'work' && [work.steps.length, work.isLive]).toEqual([2, true])
  })

  it('should open a file with the way back to the work it was part of', () => {
    const edit = selectionFor('edit:a:2', items)

    expect(edit?.type === 'edit' && [edit.step.id, edit.back?.id]).toEqual(['a:2', 'a:1'])
  })

  it('should find nothing for a step that is gone', () => {
    expect(selectionFor('work:gone', items)).toBeNull()
    expect(selectionFor(null, items)).toBeNull()
  })

  it('should write a selection as its kind and id', () => {
    expect(selectionRef({ type: 'work', id: 'a:1', steps: [] })).toBe('work:a:1')
  })

  it('should open a command as running while it is the newest step of live work', () => {
    const live = buildTimeline({
      runs: [
        run('b', {
          state: 'running',
          ended_at: null,
          steps: [
            { seq: 1, line: 'running `yarn install`', ref: 'toolu_1' },
            { seq: 2, line: 'running `yarn test`', ref: 'toolu_2' },
          ],
        }),
      ],
      messages: [],
      typing: {},
    })

    const newest = selectionFor('command:b:2', live)
    const earlier = selectionFor('command:b:1', live)

    expect(newest?.type === 'command' && [newest.isRunning, newest.back?.id]).toEqual([true, 'b:1'])
    expect(earlier?.type === 'command' && earlier.isRunning).toBe(false)
  })

  it('should keep open work open once its first steps are dropped', () => {
    const later = buildTimeline({
      runs: [
        run('c', {
          state: 'running',
          ended_at: null,
          steps: [
            { seq: 5, line: 'reading `e.py`' },
            { seq: 6, line: 'reading `f.py`' },
          ],
        }),
      ],
      messages: [],
      typing: {},
    })

    const work = selectionFor('work:c:1', later)

    expect(work?.type === 'work' && [work.id, work.steps.length, work.isLive]).toEqual(['c:5', 2, true])
  })

  it('should not stand in other work for work that is gone whole', () => {
    const later = buildTimeline({
      runs: [
        run('d', {
          state: 'running',
          ended_at: null,
          steps: [
            { seq: 5, line: 'Now the tests.', kind: 'said' },
            { seq: 6, line: 'reading `f.py`' },
          ],
        }),
      ],
      messages: [],
      typing: {},
    })

    expect(selectionFor('work:d:1', later)).toBeNull()
  })

  it('should only call work live in the latest part of its run', () => {
    const split = buildTimeline({
      runs: [
        run('e', {
          state: 'running',
          ended_at: null,
          steps: [
            { seq: 1, line: 'reading `a.py`', at: '2026-09-24T10:01:00Z' },
            { seq: 2, line: 'reading `b.py`', at: '2026-09-24T10:03:00Z' },
          ],
        }),
      ],
      messages: [message('m', '2026-09-24T10:02:00Z')],
      typing: {},
    })

    const earlier = selectionFor('work:e:1', split)
    const latest = selectionFor('work:e:2', split)

    expect(earlier?.type === 'work' && [earlier.isLive, earlier.isRunLive]).toEqual([false, true])
    expect(latest?.type === 'work' && latest.isLive).toBe(true)
  })
})
