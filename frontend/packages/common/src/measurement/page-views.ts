import { send } from './wire'
import { sendMetaEvent } from './meta-pixel'

/** The slice of a data router this module reads. Structural rather
 *  than imported so analytics does not reach into react-router's
 *  internals for a type. */
interface RouterLike {
  state: {
    location: { pathname: string; search: string }
    matches?: Array<{ route: { path?: string } }>
  }
  subscribe: (listener: (state: RouterLike['state']) => void) => () => void
}

/**
 * Page views, from the router rather than the tree.
 *
 * A SPA navigates without loading documents, so gtag's automatic
 * page_view fires exactly once per session. Subscribing to the data
 * router catches every navigation in one place — no tracker component
 * to remember in each layout, and nothing that double-fires under
 * StrictMode, because no component is involved at all.
 *
 * Each view carries two names for the same visit. `page_path` is the
 * URL as it happened, ids and all. `page_name` is the route pattern
 * the router matched — `/:workspaceId/projects/:projectId/growth`
 * — which is what a report can actually group by: every project's
 * growth page is one row, not one row per project. The pattern
 * comes from the router's own matches, so it is exactly the route
 * that rendered, ranked the way the router ranked it, with nothing
 * for this file to keep in sync.
 *
 * Deduplicated on path + query: the router notifies on loading states
 * too, and a page is not re-viewed because its data arrived.
 */
export function trackPageViews(router: RouterLike): () => void {
  let lastPage: string | undefined

  const notify = (state: RouterLike['state']) => {
    const page = state.location.pathname + state.location.search
    if (page === lastPage) return
    lastPage = page
    send('page_view', {
      page_path: page,
      page_name: matchedPattern(state) ?? state.location.pathname,
      page_location: window.location.href,
      page_title: document.title,
    })
    sendMetaEvent('PageView')
  }

  notify(router.state)
  return router.subscribe(notify)
}

/** The full route pattern, rebuilt from the matched segments. A child
 *  route's path is usually relative; one declared absolute restarts
 *  the join, which is how react-router itself reads it. */
function matchedPattern(state: RouterLike['state']): string | null {
  const segments = (state.matches ?? [])
    .map((match) => match.route.path)
    .filter((path): path is string => Boolean(path))
  if (segments.length === 0) return null
  return segments.reduce((joined, segment) => {
    if (segment.startsWith('/')) return segment
    return joined.endsWith('/') ? joined + segment : `${joined}/${segment}`
  })
}
