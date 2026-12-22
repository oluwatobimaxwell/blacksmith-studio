/**
 * The query grammar.
 *
 * `in:docs`, `by:@priya`, `since:7d` — typed inline, parsed out of the
 * text, and rendered back as removable chips in front of the caret.
 * Operators are a power-user affordance, so they are never the only
 * way to reach a filter; every one of them has an equivalent control
 * on the results page.
 */

import {
  FAMILY_ALIASES,
  KIND_ALIASES,
  KIND_FAMILY,
  KIND_LABEL_PLURAL,
  type SearchFamily,
  type SearchWindow,
} from '../../queries/search'
import { familyLabel, type FamilyLabels } from './family-label'

/**
 * What the grammar can set.
 *
 * Narrower than it was: the endpoint filters by family and by window,
 * so `in:tasks` resolves to the family its kind belongs to rather than
 * pretending to a per-kind filter the API does not offer.
 */
export interface QueryFilters {
  families: SearchFamily[]
  window: SearchWindow | null
}

const WINDOW_LABEL: Record<SearchWindow, string> = {
  '24h': 'Last 24 hours',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
}

const WINDOWS = Object.keys(WINDOW_LABEL) as SearchWindow[]

export interface QueryChip {
  /** Exactly as typed, so removing it is a string replace. */
  raw: string
  kind: 'kind' | 'family' | 'window'
  label: string
}

export interface ParsedQuery {
  /** The query with every operator removed. */
  text: string
  filters: QueryFilters
  chips: QueryChip[]
}

export function parseQuery(input: string, labels?: FamilyLabels): ParsedQuery {
  const filters: QueryFilters = { families: [], window: null }
  const chips: QueryChip[] = []
  const words: string[] = []

  for (const word of input.split(/\s+/)) {
    if (!word) continue
    const chip = readOperator(word, filters, labels)
    if (chip) chips.push(chip)
    else words.push(word)
  }

  return { text: words.join(' '), filters, chips }
}

function readOperator(word: string, filters: QueryFilters, labels?: FamilyLabels): QueryChip | null {
  const lower = word.toLowerCase()

  const [prefix, ...rest] = lower.split(':')
  const value = rest.join(':')
  if (!value) return null

  if (prefix === 'in' || prefix === 'is' || prefix === 'type') {
    const kind = KIND_ALIASES[value]
    if (kind) {
      // `in:tasks` resolves to Work: the endpoint filters by family,
      // and a chip promising a narrower cut than the API can make
      // would quietly return more than it said.
      filters.families.push(KIND_FAMILY[kind])
      return { raw: word, kind: 'kind', label: KIND_LABEL_PLURAL[kind] }
    }
    const family = FAMILY_ALIASES[value]
    if (family) {
      filters.families.push(family)
      return { raw: word, kind: 'family', label: familyLabel(family, labels) }
    }
    return null
  }

  if (prefix === 'since' || prefix === 'in_last') {
    const window = WINDOWS.find((candidate) => candidate === value)
    if (window) {
      filters.window = window
      return { raw: word, kind: 'window', label: WINDOW_LABEL[window] }
    }
  }

  return null
}

/**
 * Chips safe to draw right now.
 *
 * The token under the caret stays text until a space commits it —
 * `in:doc` is a valid operator on the way to `in:docs`, and chipping
 * it mid-word would swallow the prefix and leave the reader typing a
 * stray `s` after a chip they did not ask for. Filtering only affects
 * what is drawn: the request still reads the full parse, so a
 * finished operator narrows results without waiting for a space.
 */
export function committedChips(input: string, chips: QueryChip[]): QueryChip[] {
  if (/\s$/.test(input)) return chips
  const tail = input.trimEnd().split(/\s+/).pop()
  const last = chips[chips.length - 1]
  return last && last.raw === tail ? chips.slice(0, -1) : chips
}

/** Remove one chip's source text from the raw input. */
export function removeChip(input: string, chip: QueryChip): string {
  return input
    .split(/\s+/)
    .filter((word) => word !== chip.raw)
    .join(' ')
}

/** The last operator in the input — what backspace on an empty tail eats. */
export function lastChip(chips: QueryChip[]): QueryChip | null {
  return chips[chips.length - 1] ?? null
}
