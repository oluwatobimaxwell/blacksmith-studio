import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useStateParam } from '@/shared/hooks'

/**
 * Which file is open, held in the URL.
 *
 * In the query string rather than the route, because `buildPath`
 * replaces one occurrence per key and does not handle splat segments,
 * so a path with slashes in it cannot be a route parameter. It earns
 * its place anyway: a file somebody is reading survives a refresh,
 * can be sent to a teammate, and is the hook a ticket or a chat
 * message would use to point at a line of code later.
 */
/**
 * Whether the middle pane is the map or the file reader.
 *
 * In the URL with the rest of it. The map's own position — which
 * folder, what is picked — is already there, and a link carrying those
 * that opened on the file reader instead would be a link to nothing.
 */
export function useCodebaseView() {
  const [view, setView] = useStateParam<string>('view', '')
  return {
    isMapOpen: view === 'map',
    toggleMap: useCallback(() => setView((current) => (current === 'map' ? '' : 'map')), [setView]),
    closeMap: useCallback(() => setView(''), [setView]),
  }
}

export function useCodebasePage() {
  const [params, setParams] = useSearchParams()
  const path = params.get('path')

  const open = useCallback(
    (next: string) => {
      // `replace` so browsing a tree does not fill the back button
      // with every file glanced at on the way.
      setParams(
        (current) => {
          const updated = new URLSearchParams(current)
          updated.set('path', next)
          return updated
        },
        { replace: true },
      )
    },
    [setParams],
  )

  const close = useCallback(() => {
    setParams(
      (current) => {
        const updated = new URLSearchParams(current)
        updated.delete('path')
        return updated
      },
      { replace: true },
    )
  }, [setParams])

  return { path, open, close }
}
