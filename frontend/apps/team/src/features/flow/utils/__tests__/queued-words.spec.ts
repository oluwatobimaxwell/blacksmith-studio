import { describe, expect, it } from 'vitest'
import type { FlowQueued } from '@blacksmith/api'
import { ordinal } from '../ordinal'
import { queuedLabel } from '../queued-words'

const waiting = (extra: Partial<FlowQueued> = {}): FlowQueued => ({
  task_id: 't1',
  stage: 'build',
  place: 2,
  blocked: false,
  asked_by_id: null,
  ...extra,
})

describe('queuedLabel', () => {
  it('should name the stage and the place in line', () => {
    expect(queuedLabel(waiting())).toBe('Waiting for Build · 2nd')
  })

  it('should say a blocked ticket goes in once unblocked', () => {
    expect(queuedLabel(waiting({ blocked: true }))).toBe('Waiting for Build once unblocked')
  })
})

describe('ordinal', () => {
  it('should spell each place', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 111].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '111th',
    ])
  })
})
