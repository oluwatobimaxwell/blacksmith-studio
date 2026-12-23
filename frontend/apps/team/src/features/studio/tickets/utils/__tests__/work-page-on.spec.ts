import { describe, expect, it } from 'vitest'
import { workPageAt } from '../work-page-at'
import { workPageOn } from '../work-page-on'

describe('workPageAt', () => {
  it("should open a Flow project's board in the tab", () => {
    expect(workPageAt('/w1/projects/p1/board')).toEqual({ kind: 'board' })
  })
})

describe('workPageOn', () => {
  it('should show the board on Flow wherever the tab was left', () => {
    expect(workPageOn({ kind: 'sprint', sprintId: 's1' }, true)).toEqual({ kind: 'board' })
    expect(workPageOn(null, true)).toEqual({ kind: 'board' })
  })

  it('should keep an open ticket on Flow', () => {
    expect(workPageOn({ kind: 'ticket', taskId: 't1' }, true)).toEqual({ kind: 'ticket', taskId: 't1' })
  })

  it('should keep the page it was left on for a project on sprints', () => {
    expect(workPageOn({ kind: 'backlog' }, false)).toEqual({ kind: 'backlog' })
  })

  it('should show every sprint for a board on a project back on sprints', () => {
    expect(workPageOn({ kind: 'board' }, false)).toEqual({ kind: 'sprints' })
    expect(workPageOn(null, false)).toEqual({ kind: 'sprints' })
  })
})
