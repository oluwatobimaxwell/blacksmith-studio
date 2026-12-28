import { describe, expect, it } from 'vitest'
import { focusOf, shownTaskTabs, taskTabKey } from '../task-tab-key'

describe('shownTaskTabs', () => {
  it('should show a sprint ticket every tab', () => {
    expect(shownTaskTabs({ isFlow: false, status: 'todo', tests: 0, views: 0 })).toEqual([
      'comments',
      'tests',
      'activity',
      'views',
    ])
  })

  it('should show a Flow ticket in Backlog only its comments and activity', () => {
    expect(shownTaskTabs({ isFlow: true, status: 'backlog', tests: 0, views: 0 })).toEqual(['comments', 'activity'])
  })

  it('should show Tests from Test on or once a case is written, and Views once a design is attached', () => {
    expect(shownTaskTabs({ isFlow: true, status: 'test', tests: 0, views: 0 })).toContain('tests')
    expect(shownTaskTabs({ isFlow: true, status: 'plan', tests: 2, views: 1 })).toEqual([
      'comments',
      'tests',
      'activity',
      'views',
    ])
  })
})

describe('taskTabKey', () => {
  it('should open the tab the focus names, when the ticket shows it', () => {
    expect(taskTabKey('tests', ['comments', 'tests'])).toBe('tests')
    expect(taskTabKey('views', ['comments', 'activity'])).toBe('comments')
    expect(taskTabKey(null, ['comments'])).toBe('comments')
  })

  it('should read an old Lifecycle address as Activity', () => {
    expect(focusOf('lifecycle')).toBe('activity')
  })
})
