import { describe, expect, it } from 'vitest'
import type { QaCase } from '@blacksmith/api'
import { qaCaseGroups } from '../qa-case-groups'

const qaCase = (id: string, kind: QaCase['kind']) => ({ id, kind }) as QaCase

describe('qaCaseGroups', () => {
  it('should put the ticket cases before the regression checks', () => {
    const groups = qaCaseGroups([qaCase('r1', 'regression'), qaCase('t1', 'ticket'), qaCase('t2', 'ticket')])

    expect(groups.map((group) => [group.label, group.cases.map((each) => each.id)])).toEqual([
      ['From the ticket', ['t1', 't2']],
      ['Regression checks', ['r1']],
    ])
  })

  it('should leave out a group with nothing in it', () => {
    expect(qaCaseGroups([qaCase('t1', 'ticket')]).map((group) => group.kind)).toEqual(['ticket'])
  })
})
