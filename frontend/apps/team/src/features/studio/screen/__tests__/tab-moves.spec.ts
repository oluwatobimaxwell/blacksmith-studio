import { describe, expect, it } from 'vitest'
import { EMPTY_STUDIO_VIEW, type StudioView } from '@/stores'
import { closeTab, moveTab, openChanges, openCode, openCodeSearch, openTab } from '../utils/tab-moves'

const view = (over: Partial<StudioView> = {}): StudioView => ({ ...EMPTY_STUDIO_VIEW, ...over })

describe('openTab', () => {
  it('should open a tab beside those open, putting away the step and the side picked', () => {
    expect(openTab(view({ page: 'design', side: 'details', step: 'work:a' }), 'tests')).toEqual({
      page: 'tests',
      tabs: ['design', 'tests'],
      side: '',
      step: '',
    })
  })

  it('should keep a tab already open where it is, and the tabs as they are for the chat alone', () => {
    expect(openTab(view({ page: 'code', tabs: ['changes', 'code'] }), 'changes')).toEqual({
      page: 'changes',
      side: '',
      step: '',
    })
    expect(openTab(view({ page: 'design', tabs: ['design'] }), null)).toEqual({ page: '', side: '', step: '' })
  })
})

describe('closeTab', () => {
  it('should show the tab beside the one closed, or the chat alone once none are left', () => {
    expect(closeTab(view({ page: 'code', tabs: ['changes', 'code'] }), 'code')).toMatchObject({
      page: 'changes',
      tabs: ['changes'],
    })
    expect(closeTab(view({ page: 'code', tabs: ['code'] }), 'code')).toMatchObject({ page: '', tabs: [] })
  })
})

describe('moveTab', () => {
  it('should put a dragged tab where the other was, the ones between shifting over', () => {
    const tabs = ['tickets', 'code', 'security', 'changes']
    expect(moveTab(view({ page: 'code', tabs }), 'changes', 'code')).toEqual({
      tabs: ['tickets', 'changes', 'code', 'security'],
    })
    expect(moveTab(view({ page: 'code', tabs }), 'tickets', 'security')).toEqual({
      tabs: ['code', 'security', 'tickets', 'changes'],
    })
  })

  it('should change nothing for a tab dropped on itself or one not open', () => {
    expect(moveTab(view({ page: 'code', tabs: ['code', 'tickets'] }), 'code', 'code')).toEqual({})
    expect(moveTab(view({ page: 'code', tabs: ['code', 'tickets'] }), 'design', 'code')).toEqual({})
  })
})

describe('openCode', () => {
  it('should open a file on the Code tab at a line, letting the diff picked elsewhere go', () => {
    expect(openCode(view({ diff: 'a.py', step: 'work:a' }), 'src/app.py', 12)).toMatchObject({
      page: 'code',
      file: 'src/app.py',
      line: 12,
      diff: '',
      step: '',
    })
    expect(openCode(view({ file: 'old.py', line: 3 }), null)).toMatchObject({ file: '', line: 0 })
  })

  it("should bring back the chat's own branch, which a file pointed at in the chat is on", () => {
    expect(openCode(view({ branch: 'S1-002-logout' }), 'src/app.py')).toMatchObject({ branch: '' })
  })

  it('should put the cursor in the search on the Code tab', () => {
    expect(openCodeSearch(view())).toMatchObject({ page: 'code', focusSearch: true })
  })
})

describe('openChanges', () => {
  it('should open Changes on the branch given', () => {
    expect(openChanges(view(), 'S1-002-logout')).toMatchObject({ page: 'changes', branch: 'S1-002-logout' })
  })
})
