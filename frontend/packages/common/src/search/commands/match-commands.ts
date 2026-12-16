import type { CommandVerb, PaletteCommand } from './types'

const VERBS: CommandVerb[] = ['goto', 'new']

/**
 * Unprompted, commands are a garnish on the results — three at most,
 * so a query that happens to share a word with a page cannot bury the
 * things the reader was actually looking for.
 */
const UNPROMPTED_LIMIT = 3

export interface CommandQuery {
  /** Null when the reader is searching rather than commanding. */
  verb: CommandVerb | null
  term: string
}

/**
 * A verb on its own is a menu; a verb with words is a filter.
 *
 * `goto:` is accepted alongside `goto ` because the rest of the
 * grammar is colon-separated (`in:docs`, `since:7d`) and typing the
 * habit should not produce nothing.
 */
export function parseCommandQuery(input: string): CommandQuery {
  const trimmed = input.trim()
  const lower = trimmed.toLowerCase()

  for (const verb of VERBS) {
    if (lower === verb) return { verb, term: '' }
    if (lower.startsWith(`${verb} `) || lower.startsWith(`${verb}:`)) {
      return { verb, term: trimmed.slice(verb.length + 1).trim() }
    }
  }

  return { verb: null, term: trimmed }
}

/**
 * The commands a query names.
 *
 * Named prefixes win over buried ones, so `note` offers Notes before
 * Notifications — a reader typing the start of a word means the start
 * of a word.
 */
export function matchCommands(input: string, commands: PaletteCommand[]): PaletteCommand[] {
  const { verb, term } = parseCommandQuery(input)
  const needle = term.toLowerCase()
  const pool = verb ? commands.filter((command) => command.verb === verb) : commands

  if (!needle) return verb ? pool : []

  const matched = pool
    .filter((command) => command.label.toLowerCase().includes(needle))
    .sort((a, b) => rank(a, needle) - rank(b, needle))

  return verb ? matched : matched.slice(0, UNPROMPTED_LIMIT)
}

function rank(command: PaletteCommand, needle: string): number {
  return command.label.toLowerCase().startsWith(needle) ? 0 : 1
}
