import { describe, expect, it } from 'vitest'
import { studioActions } from '@/stores'
import { appRouteOf, onRoute } from '../utils/app-tab-route'
import { changeAppTabView } from '../utils/app-tab-view'

describe('app tab route', () => {
  it('should open a tab on its kept route, in place of the one its manifest names', () => {
    expect(onRoute('https://a1.apps.test/1.0.0/index.html#/', '/tickets/t1')).toBe(
      'https://a1.apps.test/1.0.0/index.html#/tickets/t1',
    )
    expect(onRoute('https://a1.apps.test/1.0.0/index.html#/', '')).toBe('https://a1.apps.test/1.0.0/index.html#/')
    expect(onRoute('https://a1.apps.test/1.0.0/tab/index.html', '/tickets/t1')).toBe(
      'https://a1.apps.test/1.0.0/tab/index.html',
    )
  })

  it('should keep only a path in the app', () => {
    expect(appRouteOf({ route: '/tickets/t1?tab=notes' })).toBe('/tickets/t1?tab=notes')
    expect(appRouteOf({ route: 'tickets' })).toBeNull()
    expect(appRouteOf({ route: '/a b' })).toBeNull()
    expect(appRouteOf({})).toBeNull()
  })

  it("should keep the route with the rest of the tab's view, writing nothing for the same one", () => {
    changeAppTabView('r1', 'acme.roadmap', { route: '/tickets/t1' })
    const kept = studioActions.get('r1').appViews

    changeAppTabView('r1', 'acme.roadmap', { route: '/tickets/t1' })

    expect(kept['acme.roadmap']).toEqual({ view: 'preview', viewport: 'desktop', file: '', route: '/tickets/t1' })
    expect(studioActions.get('r1').appViews).toBe(kept)
  })
})
