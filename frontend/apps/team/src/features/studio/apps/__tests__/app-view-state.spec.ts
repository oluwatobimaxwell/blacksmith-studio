import { afterEach, describe, expect, it } from 'vitest'
import { studioActions } from '@/stores'
import { studioStorage } from '@/stores/studio/studio-store'
import { closeTab } from '../../screen/utils/tab-moves'
import { APP_STATE_BYTES, appStateOf, appStateSlot } from '../utils/app-view-state'

afterEach(() => studioStorage.flush())

describe("an app's saved view", () => {
  it('should take JSON up to the size, and nothing past it', () => {
    expect(appStateOf({ state: { tab: 'board' } })).toBe('{"tab":"board"}')
    expect(appStateOf({})).toBe('null')
    expect(appStateOf({ state: 'x'.repeat(APP_STATE_BYTES) })).toBeNull()
  })

  it("should keep each app's view in its chat's view, apart from other chats'", () => {
    appStateSlot('c1', 'acme.roadmap').save('{"tab":"board"}')

    expect(appStateSlot('c1', 'acme.roadmap').read()).toEqual({ tab: 'board' })
    expect(appStateSlot('c2', 'acme.roadmap').read()).toBeNull()
  })

  it('should write nothing for the same view saved again', () => {
    const slot = appStateSlot('c4', 'acme.roadmap')
    slot.save('{"tab":"board"}')
    const before = studioActions.get('c4')

    slot.save('{"tab":"board"}')

    expect(studioActions.get('c4').appStates).toBe(before.appStates)
  })

  it('should let the view go with its tab', () => {
    studioActions.update('c5', {
      tabs: ['acme.roadmap', 'tickets'],
      page: 'tickets',
      appStates: { 'acme.roadmap': '1' },
    })

    expect(closeTab(studioActions.get('c5'), 'acme.roadmap').appStates).toEqual({})
    expect(closeTab(studioActions.get('c5'), 'tickets')).not.toHaveProperty('appStates')
  })

  it("should let how the app's tab was shown go with it", () => {
    studioActions.update('c6', {
      tabs: ['acme.roadmap', 'tickets'],
      page: 'tickets',
      appViews: { 'acme.roadmap': { view: 'code', viewport: 'phone', file: 'ui/app.tsx', route: '/tickets/t1' } },
    })

    expect(closeTab(studioActions.get('c6'), 'acme.roadmap').appViews).toEqual({})
    expect(closeTab(studioActions.get('c6'), 'tickets')).not.toHaveProperty('appViews')
  })
})
