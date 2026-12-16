import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import { useAuthUser } from '@blacksmith/auth'
import { useStateParams } from '../hooks'
import { useSearchHotkey } from './hooks'
import { SEARCH_PALETTE_OPEN, SEARCH_PALETTE_PARAM, SEARCH_QUERY_PARAM } from './params'

type LauncherKey = typeof SEARCH_PALETTE_PARAM | typeof SEARCH_QUERY_PARAM

interface SearchLauncher {
  isOpen: boolean
  /** What is in the field — seeded by callers, then written as it is typed. */
  query: string
  open: (seed?: string) => void
  close: () => void
  setQuery: (query: string) => void
}

const SearchContext = createContext<SearchLauncher | null>(null)

export function useSearchLauncher(): SearchLauncher {
  const value = useContext(SearchContext)
  if (!value) {
    throw new Error('useSearchLauncher must be used inside <SearchProvider>')
  }
  return value
}

/**
 * Launcher state and the global shortcut — no UI.
 *
 * The palette is mounted separately by `SearchLayer`, so anything
 * that only needs to *open* search (the rail button, a page's "search
 * this") can sit inside this provider without dragging a modal, a
 * query, and a router match into its tree.
 *
 * Open state and the query both live in the URL, like the full
 * view's: every other overlay in the app is addressable,
 * a search someone ran is a link they can send, and a reload no longer
 * drops the reader somewhere they did not ask to be. The context stays
 * as the API so callers never touch the keys.
 *
 * Both keys move in one write, so opening with a seed and clearing on
 * close can never half-apply.
 *
 * `useStateParams` writes with `replace`, so none of this leaves a
 * history entry to press back through — Escape closes it, as it always
 * did.
 */
export function SearchProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthUser()
  const [params, setParams] = useStateParams<LauncherKey>({
    [SEARCH_PALETTE_PARAM]: '',
    [SEARCH_QUERY_PARAM]: '',
  })

  const open = useCallback(
    (seed = '') =>
      setParams({
        [SEARCH_PALETTE_PARAM]: SEARCH_PALETTE_OPEN,
        // Opening is a fresh start: an unseeded open clears whatever
        // the last one left behind rather than reopening on top of it.
        [SEARCH_QUERY_PARAM]: seed || undefined,
      }),
    [setParams],
  )

  const close = useCallback(
    () =>
      setParams({
        [SEARCH_PALETTE_PARAM]: undefined,
        [SEARCH_QUERY_PARAM]: undefined,
      }),
    [setParams],
  )

  const setQuery = useCallback((query: string) => setParams({ [SEARCH_QUERY_PARAM]: query || undefined }), [setParams])

  useSearchHotkey(
    useCallback(() => {
      if (user) open()
    }, [user, open]),
  )

  const value = useMemo(
    () => ({
      isOpen: params[SEARCH_PALETTE_PARAM] !== '',
      query: params[SEARCH_QUERY_PARAM],
      open,
      close,
      setQuery,
    }),
    [params, open, close, setQuery],
  )

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>
}
