import { useEffect, useRef, useState } from 'react'
import { useDebounce } from '@blacksmith/common/debounce'
import { chatOwnerId, useChatCodeSearch, type ChatTarget } from '@/api/hooks/chat'
import { useStableCallback } from '@/shared/hooks'
import { studioActions, useStudioView } from '@/stores'
import { searchSummary } from '../utils/search-summary'
import { useCodeSearchHotkey } from './use-code-search-hotkey'
import { useIsTabShown } from '../../screen/hooks/use-is-tab-shown'

/**
 * Searching a ticket's or a chat's code from the top of the Code page's explorer. While there is a search, what it found takes
 * the tree's place; the results can be hidden to look through the files with the search kept, and come back with a
 * press or with more typing. The box keeps what is typed and the chat's view follows it a moment later, without the
 * page redrawing on every key; whether case matters, whether it is a pattern and whether the results are hidden are
 * kept there too. ⌘⇧F, or the studio sending the reader here, puts the cursor in
 * the box.
 */
export function useCodeSearch(target: ChatTarget) {
  const id = chatOwnerId(target)
  const kept = useStudioView(id, 'query')
  const matchCase = useStudioView(id, 'matchCase')
  const regex = useStudioView(id, 'regex')
  const isHidden = useStudioView(id, 'resultsHidden')
  const focusSearch = useStudioView(id, 'focusSearch')
  const [text, setTextState] = useState(kept)
  const query = useDebounce(text, 250)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const search = useChatCodeSearch(target, { query, matchCase, regex })
  const focus = useStableCallback(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  })
  // The studio answers it while the Code tab is kept behind another, opening the tab on its search.
  useCodeSearchHotkey(focus, useIsTabShown())

  useEffect(() => {
    if (query !== kept) studioActions.update(id, { query })
  }, [id, query, kept])

  useEffect(() => {
    if (!focusSearch) return
    focus()
    studioActions.update(id, { focusSearch: false })
  }, [id, focusSearch, focus])

  // What was searched lags what is typed by the debounce; the results answer the former.
  const hasSearched = query.trim().length >= 2
  const isActive = text.trim().length >= 2
  return {
    text,
    /** Typing shows the results again, should they have been hidden. */
    setText: (next: string) => {
      setTextState(next)
      if (isHidden) studioActions.update(id, { resultsHidden: false })
    },
    clear: () => {
      setTextState('')
      studioActions.update(id, { resultsHidden: false })
    },
    inputRef,
    matchCase,
    regex,
    toggleCase: () => studioActions.update(id, { matchCase: !matchCase }),
    toggleRegex: () => studioActions.update(id, { regex: !regex }),
    found: hasSearched ? (search.data ?? null) : null,
    summary: hasSearched && search.data ? searchSummary(search.data) : null,
    isSearching: hasSearched && search.isFetching,
    errorMessage: hasSearched ? (search.errorMessage ?? null) : null,
    /** A search is in the box. */
    isActive,
    /** The results are in the tree's place: there is a search, and they have not been hidden. */
    showsResults: isActive && !isHidden,
    toggleResults: () => studioActions.update(id, { resultsHidden: !isHidden }),
  }
}

export type CodeSearch = ReturnType<typeof useCodeSearch>
