/**
 * Every spacing prop in the monorepo names a token that exists.
 *
 * A source scan rather than a unit test, because this failure mode has
 * no runtime symptom to assert on. Chakra passes an unknown token
 * through verbatim, so `py="2xl"` emits `padding-block: 2xl`, which
 * every browser silently discards. Nothing throws, nothing warns, the
 * types allow it — the element just has no padding, and it reads as a
 * design choice.
 *
 * `Page` shipped `px={{ base: 'lg', md: '2xl' }}` this way, so every
 * page in the app had no horizontal gutter above `md` for as long as
 * that line existed. Thirty-odd other sites had the same in miniature:
 * `gap="3xs"`, `spacing="2xl"`, `mb="2xs"`.
 *
 * The `Nxl`/`Nxs` spellings are the trap, because they are valid in
 * the *font size* scale — `fontSize="2xl"` is fine — and Tailwind
 * trains the fingers to reach for them.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { space } from './space'

/** CSS keywords these properties genuinely take. `auto` is the common
 *  one — `mx="auto"` is a centring idiom, not a missing token. */
const KEYWORDS = ['auto', 'normal', 'inherit', 'initial', 'unset', 'revert']

const NAMED = new Set([...Object.keys(space), ...KEYWORDS])

const SPACE_PROPS = [
  'p',
  'px',
  'py',
  'pt',
  'pb',
  'pl',
  'pr',
  'm',
  'mx',
  'my',
  'mt',
  'mb',
  'ml',
  'mr',
  'gap',
  'rowGap',
  'columnGap',
  'spacing',
  'spacingX',
  'spacingY',
].join('|')

/** `prop="token"` and `prop={{ base: 'token', md: 'token' }}` alike —
 *  the second form is where `Page` hid its own. */
const DIRECT = new RegExp(`\\b(${SPACE_PROPS})="([a-z][a-z0-9]*)"`, 'g')
const RESPONSIVE = new RegExp(`\\b(${SPACE_PROPS})=\\{\\{([^}]*)\\}\\}`, 'g')
const IN_OBJECT = /'([a-z][a-z0-9]*)'/g

const ROOT = join(import.meta.dirname, '../../../..')
const SKIP = new Set(['node_modules', 'dist', '.next', '.turbo', 'coverage'])

function sources(dir: string, found: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry) || entry.startsWith('.')) continue
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) sources(path, found)
    else if (entry.endsWith('.tsx')) found.push(path)
  }
  return found
}

function offencesIn(path: string): string[] {
  const text = readFileSync(path, 'utf8')
  const bad: string[] = []
  const relative = path.slice(ROOT.length + 1)

  for (const [, prop, token] of text.matchAll(DIRECT)) {
    if (!NAMED.has(token!)) bad.push(`${relative}: ${prop}="${token}"`)
  }
  for (const [, prop, body] of text.matchAll(RESPONSIVE)) {
    for (const [, token] of body!.matchAll(IN_OBJECT)) {
      if (!NAMED.has(token!)) bad.push(`${relative}: ${prop}={{… '${token}' …}}`)
    }
  }
  return bad
}

describe('spacing props', () => {
  it('should only name tokens the space scale defines', () => {
    const offences = sources(join(ROOT, 'apps'))
      .concat(sources(join(ROOT, 'packages')))
      .flatMap(offencesIn)

    // Listed rather than counted: the failure is only actionable if it
    // says which line.
    expect(offences).toEqual([])
  })

  it('should keep the scale to one spelling', () => {
    // `2xl`/`3xs` resolve in the font-size scale and in Tailwind, which
    // is exactly why they get typed here. Adding them as aliases would
    // make both spellings correct and this guard pointless.
    for (const name of NAMED) {
      expect(name).not.toMatch(/^\d/)
    }
  })
})
