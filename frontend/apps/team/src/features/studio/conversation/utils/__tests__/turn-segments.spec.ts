import { describe, expect, it } from 'vitest'
import { parseTestingStep } from '@blacksmith/common'
import type { TurnBlock } from '../timeline-types'
import { turnSegments } from '../turn-segments'

const testing = (id: string, fields: object): TurnBlock => ({
  type: 'testing',
  id,
  runId: 'r1',
  ref: id,
  step: parseTestingStep(JSON.stringify(fields))!,
})
const prose = (id: string): TurnBlock => ({ type: 'prose', id, text: 'Checking the pager.' }) as TurnBlock

describe('turnSegments', () => {
  it("should draw a case's tries and its mark as one card where the first try was", () => {
    const segments = turnSegments([
      testing('t1', { tool: 'use_preview', case_id: 'c1' }),
      prose('p1'),
      testing('t2', { tool: 'use_preview', case_id: 'c1' }),
      testing('m1', { tool: 'mark_test_case', case_id: 'c1', result: 'passed' }),
    ])

    expect(segments.map((each) => each.type)).toEqual(['test-case', 'prose'])
    const card = segments[0] as Extract<(typeof segments)[number], { type: 'test-case' }>
    expect(card.tries.map((each) => each.id)).toEqual(['t1', 't2'])
    expect(card.mark?.id).toBe('m1')
  })

  it('should put a try that names no case with the case the tester marks next', () => {
    const segments = turnSegments([
      testing('t1', { tool: 'use_preview', case_id: 'c1' }),
      testing('m1', { tool: 'mark_test_case', case_id: 'c1', result: 'passed' }),
      testing('t2', { tool: 'use_preview' }),
      prose('p1'),
      testing('t3', { tool: 'use_preview' }),
      testing('m2', { tool: 'mark_test_case', case_id: 'c2', result: 'failed' }),
      testing('t4', { tool: 'use_preview' }),
    ])

    expect(segments.map((each) => (each.type === 'test-case' ? each.caseId : each.type))).toEqual([
      'c1',
      'c2',
      'prose',
      'testing',
    ])
    const second = segments[1] as Extract<(typeof segments)[number], { type: 'test-case' }>
    expect(second.tries.map((each) => each.id)).toEqual(['t2', 't3'])
  })

  it('should give each case its own card', () => {
    const segments = turnSegments([
      testing('t1', { tool: 'use_preview', case_id: 'c1' }),
      testing('t2', { tool: 'use_preview', case_id: 'c2' }),
    ])

    expect(segments.map((each) => each.type === 'test-case' && each.caseId)).toEqual(['c1', 'c2'])
  })

  it('should leave a try for no case and the cases written as cards of their own', () => {
    const segments = turnSegments([
      testing('t1', { tool: 'use_preview' }),
      testing('w1', { tool: 'save_test_cases', titles: ['A'] }),
    ])

    expect(segments.map((each) => each.type)).toEqual(['testing', 'testing'])
  })
})
