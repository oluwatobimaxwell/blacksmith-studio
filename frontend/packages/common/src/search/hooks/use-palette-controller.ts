import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSearch, type SearchRequest } from '../../queries/search'
import { useDebounce } from '../../hooks'
import { parseCommandQuery, usePaletteCommands, type PaletteCommand } from '../commands'
import type { PaletteItem, RowHit } from '../types'
import { committedChips, flattenGroups, groupHits, parseQuery, removeChip, type QueryChip } from '../utils'
import { useListNavigation } from './use-list-navigation'
import { useRecentHits } from './use-recent-hits'
import { useSearchScope } from './use-search-scope'
import { useSearchRoutes } from '../search-routes'

/** Enough to fill the panel twice over; the per-family cap does the shaping. */
const PALETTE_LIMIT = 30
/** Per family, so no single family can push the others below the fold. */
const PER_FAMILY = 4
/** Long enough to skip the middle of a word, short enough to feel live. */
const DEBOUNCE_MS = 140

interface Options {
  isOpen: boolean
  /** The field's value, held in the URL. */
  query: string
  setQuery: (query: string) => void
}

/**
 * Nothing here closes the palette. Open state is a URL param now, so
 * every exit is a consequence of the navigation rather than a second
 * step beside it — and a `close()` next to a `navigate()` would be two
 * `setSearchParams` in one tick, where the second overwrites the
 * first from a stale snapshot.
 */
export function usePaletteController({ isOpen, query, setQuery }: Options) {
  const navigate = useNavigate()
  const { hitHref } = useSearchRoutes()
  const { projectId, projectName } = useSearchScope()
  const recents = useRecentHits(projectId)

  // A local echo of the URL, so a keystroke paints the field instead of
  // navigating the router. The param is still what the field is *for*
  // — it is read on the way in and written on the way out.
  const [input, setInput] = useState(query)
  const wasOpen = useRef(false)
  /** What the URL was last told, so a write never repeats itself. */
  const written = useRef(query)

  // Read on the open transition only. Keyed on `query` as well, a
  // write landing mid-word would set the field back to the last
  // settled value and eat whatever was typed since.
  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      setInput(query)
      written.current = query
    }
    wasOpen.current = isOpen
  }, [isOpen, query])

  const debounced = useDebounce(input, DEBOUNCE_MS)

  // Written on the same beat as the request, rather than per keystroke:
  // every param write is a router navigation, and the whole app renders
  // under it. The guard keeps a still-settling value from overwriting
  // the seed an `open(...)` just placed.
  // Only when the query actually moved. This effect re-runs whenever
  // `setQuery` changes identity, which react-router does on every
  // navigation — and a repeat write is still a navigation, made
  // against the snapshot from before the one that just happened. That
  // is how a redundant write silently undoes a real one.
  useEffect(() => {
    if (!isOpen || debounced !== input) return
    if (written.current === debounced) return
    written.current = debounced
    setQuery(debounced)
  }, [debounced, input, isOpen, setQuery])
  // Chips come off the live input so they land on the keystroke that
  // completes them; the request comes off the debounced copy.
  const live = useMemo(() => parseQuery(input), [input])
  const chips = useMemo(() => committedChips(input, live.chips), [input, live.chips])
  const settled = useMemo(() => parseQuery(debounced), [debounced])

  // A verb takes the whole input. `goto sprints` is an instruction,
  // not a phrase to look for, so it neither runs a search nor leaves
  // the recents underneath it — the list is the commands and nothing
  // else, and the request never leaves the client.
  const command = useMemo(() => parseCommandQuery(input), [input])
  const commands = usePaletteCommands(input)
  const isCommanding = command.verb !== null

  // Words, not filters. A chip on its own arms a refinement of a
  // search nobody has typed yet — treating it as a query would run an
  // empty one and report "nothing found", when the honest state is
  // still "waiting for words".
  const hasQuery = !isCommanding && settled.text.length > 0

  const request = useMemo<SearchRequest>(
    () => ({
      q: settled.text,
      projectId: projectId ?? '',
      family: settled.filters.families[0] ?? '',
      window: settled.filters.window ?? '',
      sort: 'relevance',
      limit: PALETTE_LIMIT,
    }),
    [settled, projectId],
  )

  const search = useSearch(request, isOpen && !isCommanding)

  const groups = useMemo(
    () =>
      groupHits(
        (search.data?.hits ?? []).filter((hit) => hitHref(hit) !== null),
        PER_FAMILY,
      ),
    [search.data, hitHref],
  )
  const flatHits = useMemo(() => flattenGroups(groups), [groups])
  const rows: RowHit[] = isCommanding ? [] : hasQuery ? flatHits : recents.hits

  const openRow = useCallback(
    (row: RowHit, inNewTab = false) => {
      recents.rememberHit(row)
      // The API sends ids, not paths — which route a hit opens is
      // this client's decision, and `hitHref` is where it makes it.
      const href = hitHref(row)
      if (!href) return
      if (inNewTab) {
        window.open(href, '_blank', 'noopener')
        return
      }
      navigate(href)
    },
    [navigate, recents, hitHref],
  )

  const openCommand = useCallback(
    (target: PaletteCommand) => {
      navigate(target.href)
    },
    [navigate],
  )

  // Commands first. They are the only rows whose destination the
  // reader named exactly, so anything the search merely thinks is
  // relevant sits below them.
  const items = useMemo<PaletteItem[]>(
    () => [
      ...commands.map((entry) => ({
        type: 'command' as const,
        key: entry.id,
        command: entry,
      })),
      ...rows.map((hit) => ({ type: 'hit' as const, key: hit.id, hit })),
    ],
    [commands, rows],
  )

  const navigation = useListNavigation<PaletteItem>({
    items,
    onCommit: (item, event) => {
      if (item.type === 'command') {
        openCommand(item.command)
        return
      }
      openRow(item.hit, event.metaKey || event.ctrlKey)
    },
  })

  const active = items[navigation.index]

  const onRemoveChip = useCallback((chip: QueryChip) => setInput((current) => removeChip(current, chip)), [])

  const onInputKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      // Backspace on an empty field eats the whole chip in front of
      // the caret rather than unspooling `in:docs` a character at a
      // time — the chip is one object on screen, so it deletes as one.
      if (event.key === 'Backspace' && chips.length && event.currentTarget.value === '') {
        const trailing = chips[chips.length - 1]
        if (trailing) {
          event.preventDefault()
          onRemoveChip(trailing)
          return
        }
      }

      if (event.key === 'Escape' && input) {
        event.preventDefault()
        event.stopPropagation()
        setInput('')
        return
      }

      navigation.onKeyDown(event)
    },
    [chips, input, navigation, onRemoveChip],
  )

  return {
    input,
    setInput,
    chips,
    onRemoveChip,
    projectName,
    /** Search is fenced to an open project; the verbs are too. */
    hasProject: !!projectId,
    groups,
    rows,
    items,
    commands,
    /** What the command rows should highlight, minus the verb. */
    commandTerm: command.term,
    isCommanding,
    /** The preview follows hits only — a command has nothing to show. */
    activeRow: active?.type === 'hit' ? active.hit : undefined,
    activeIndex: navigation.index,
    setActiveIndex: navigation.setIndex,
    hasQuery,
    isSearching: search.isFetching,
    isStale: search.isPlaceholderData && search.isFetching,
    onInputKeyDown,
    openRow,
    openCommand,
    recents,
  }
}

export type PaletteController = ReturnType<typeof usePaletteController>
