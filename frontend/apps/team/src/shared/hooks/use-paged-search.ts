import { useCallback, useState } from 'react'
import { useDebounce, useStateParam } from '@blacksmith/common/hooks'

/**
 * A list page's slice, search and page: the slice and the search kept in the URL, the search settled before it is
 * asked for, and the page back to the first whenever either changes, in the same render, so a page of the old list is
 * never asked for the new one.
 */
export function usePagedSearch<T extends string>(tabParam: string, defaultTab: T) {
  const [tab, setTab] = useStateParam<T>(tabParam, defaultTab)
  const [search, setSearch] = useStateParam('q', '')
  const term = useDebounce(search.trim())
  const key = `${tab}|${term}`
  const [paging, setPaging] = useState({ key, page: 1 })
  const page = paging.key === key ? paging.page : 1
  const setPage = useCallback((next: number) => setPaging({ key, page: next }), [key])

  return { tab, setTab, search, setSearch, term, page, setPage }
}
