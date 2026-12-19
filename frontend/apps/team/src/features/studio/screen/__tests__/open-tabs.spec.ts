import { describe, expect, it } from 'vitest'
import { openTabsOf, tabAfterClosing } from '../utils/open-tabs'
import { newTabKey, tabPageOf } from '../utils/tab-keys'

describe('openTabsOf', () => {
  it('should keep the tabs listed and the one shown, each once, by key', () => {
    expect(openTabsOf(['changes', 'nope', 'artifacts~2'], 'code')).toEqual(['changes', 'artifacts~2', 'code'])
    expect(openTabsOf([], 'design')).toEqual(['design'])
    expect(openTabsOf([], '')).toEqual([])
  })
})

describe('tabAfterClosing', () => {
  it("should leave out an outside app's tab once the project no longer has the app", () => {
    const has = (page: string) => page === 'acme.roadmap'

    expect(openTabsOf(['tickets', 'acme.roadmap', 'gone.app'], 'gone.app', has)).toEqual(['tickets', 'acme.roadmap'])
  })

  it('should keep the shown tab, or show the one before the closed one, else the one after', () => {
    expect(tabAfterClosing(['changes', 'code'], 'changes', 'code')).toBe('changes')
    expect(tabAfterClosing(['changes', 'code', 'tests'], 'code', 'code')).toBe('changes')
    expect(tabAfterClosing(['changes', 'code'], 'changes', 'changes')).toBe('code')
    expect(tabAfterClosing(['code'], 'code', 'code')).toBe('')
  })
})

describe('tab keys', () => {
  it('should read the page of a copy and number a new copy after those open', () => {
    expect(tabPageOf('artifacts~3')).toBe('artifacts')
    expect(newTabKey('artifacts', [])).toBe('artifacts')
    expect(newTabKey('artifacts', ['artifacts', 'artifacts~2'])).toBe('artifacts~3')
  })
})
