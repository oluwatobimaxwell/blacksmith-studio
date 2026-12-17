/**
 * The analytics layer, in the state tests run in: no measurement id
 * and no production build, so nothing must ever reach a network — the
 * module narrates to the console instead. That narration is also the
 * observable seam, so the specs listen there.
 */

import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { initAnalytics } from '../wire'
import { initMetaPixel, sendMetaEvent } from '../meta-pixel'
import { track, tracked } from '../catalogue'
import { trackPageViews } from '../page-views'
import { trackSignedUp } from '../conversions'

let debug: MockInstance<typeof console.debug>

beforeEach(() => {
  debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
})

afterEach(() => {
  debug.mockRestore()
})

describe('the analytics wire', () => {
  it('should not load the gtag script while sending is off', () => {
    initAnalytics()

    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull()
    expect(window.dataLayer).toBeUndefined()
  })

  it('should narrate an event instead of sending it', () => {
    track('sprint_started', { sprint: 's1' })

    expect(debug).toHaveBeenCalledWith('[analytics]', 'sprint_started', { sprint: 's1' })
  })

  it('should track and then run the wrapped handler, arguments intact', () => {
    const handler = vi.fn()
    const onClick = tracked('sprint_completed', { sprint: 's1' }, handler)

    onClick('the-click-event')

    expect(debug).toHaveBeenCalledWith('[analytics]', 'sprint_completed', { sprint: 's1' })
    expect(handler).toHaveBeenCalledWith('the-click-event')
  })

  it('should stand alone when there is nothing else to do', () => {
    expect(() => tracked('sprint_started', { sprint: 's1' })()).not.toThrow()
  })
})

describe('the meta pixel wire', () => {
  it('should not load the fbevents script while sending is off', () => {
    initMetaPixel()

    expect(document.querySelector('script[src*="fbevents"]')).toBeNull()
    expect(window.fbq).toBeUndefined()
  })

  it('should narrate an event instead of sending it', () => {
    sendMetaEvent('CompleteRegistration')

    expect(debug).toHaveBeenCalledWith('[meta-pixel]', 'CompleteRegistration', undefined)
  })
})

describe('conversions', () => {
  it('should narrate the event to both wires', () => {
    trackSignedUp('email')

    expect(debug).toHaveBeenCalledWith('[analytics]', 'signed_up', {
      method: 'email',
      source: '(direct)',
    })
    expect(debug).toHaveBeenCalledWith('[meta-pixel]', 'CompleteRegistration', {
      method: 'email',
    })
  })
})

describe('page views', () => {
  interface FakeState {
    location: { pathname: string; search: string }
    matches?: Array<{ route: { path?: string } }>
  }

  function fakeRouter(pathname = '/', matches?: FakeState['matches']) {
    const listeners: Array<(state: FakeState) => void> = []
    return {
      state: { location: { pathname, search: '' }, matches },
      subscribe(listener: (typeof listeners)[number]) {
        listeners.push(listener)
        return () => {}
      },
      navigate(next: string, search = '', nextMatches?: FakeState['matches']) {
        listeners.forEach((fn) => fn({ location: { pathname: next, search }, matches: nextMatches }))
      },
    }
  }

  const pageViews = () => debug.mock.calls.filter(([, name]) => name === 'page_view')

  it('should record the first page and every navigation after it', () => {
    const router = fakeRouter('/portfolio')
    trackPageViews(router)

    router.navigate('/portfolio/ada')

    expect(pageViews().map(([, , params]) => (params as { page_path: string }).page_path)).toEqual([
      '/portfolio',
      '/portfolio/ada',
    ])
  })

  it('should tell the meta pixel wire about every page too', () => {
    const router = fakeRouter('/portfolio')
    trackPageViews(router)

    router.navigate('/portfolio/ada')

    const metaViews = debug.mock.calls.filter(([, name]) => name === 'PageView')
    expect(metaViews).toHaveLength(2)
  })

  it('should not re-view a page because its data arrived', () => {
    // The router notifies on loading states too; same path twice is
    // one view.
    const router = fakeRouter('/portfolio')
    trackPageViews(router)

    router.navigate('/portfolio')
    router.navigate('/portfolio')

    expect(pageViews()).toHaveLength(1)
  })

  it('should count a query change as a new page', () => {
    const router = fakeRouter('/portfolio/ada')
    trackPageViews(router)

    router.navigate('/portfolio/ada', '?tab=share')

    expect(pageViews()).toHaveLength(2)
  })

  it('should name the page by the route pattern the router matched', () => {
    // Ids grouped away: every project's growth page is one row in a
    // report, not one row per project.
    const router = fakeRouter('/org-1/projects/proj-1/growth', [
      { route: { path: '/:workspaceId/projects/:projectId' } },
      { route: { path: 'growth' } },
    ])
    trackPageViews(router)

    const [, , params] = pageViews()[0]!
    expect((params as { page_name: string }).page_name).toBe('/:workspaceId/projects/:projectId/growth')
    expect((params as { page_path: string }).page_path).toBe('/org-1/projects/proj-1/growth')
  })

  it('should fall back to the path when the router offers no matches', () => {
    const router = fakeRouter('/somewhere')
    trackPageViews(router)

    const [, , params] = pageViews()[0]!
    expect((params as { page_name: string }).page_name).toBe('/somewhere')
  })
})
