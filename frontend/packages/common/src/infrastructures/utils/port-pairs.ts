import type { TargetPortRequest } from '@blacksmith/api'

const PAIR = /^(\d{1,5}):(\d{1,5})$/

const inRange = (port: number) => port >= 1 && port <= 65535

/** Ports as the form writes them: `8010:8000, 8011:8001`, the server's first. */
export function portPairsText(pairs: readonly TargetPortRequest[]): string {
  return pairs.map((each) => `${each.published}:${each.target}`).join(', ')
}

/** The ports written as `server:container`, separated by commas; none for an empty text, and null for one that does not
 *  read as ports. */
export function parsePortPairs(text: string): TargetPortRequest[] | null {
  const parts = text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  const pairs = parts
    .map((part) => PAIR.exec(part))
    .map((found) => (found ? { published: Number(found[1]), target: Number(found[2]) } : null))
  if (pairs.some((pair) => !pair || !inRange(pair.published) || !inRange(pair.target))) return null
  return pairs as TargetPortRequest[]
}

/** Why written ports cannot be used, or nothing when they can. */
export function portPairsProblem(text: string): string {
  const pairs = parsePortPairs(text)
  if (!pairs) return 'Write each as server:container, like 8010:8000, with ports from 1 to 65535.'
  const published = pairs.map((each) => each.published)
  return new Set(published).size < published.length ? 'Each port on the server can be opened once.' : ''
}

/** One port as the drawer edits it: a box for the server's, one for the container's. */
export interface PortRow {
  published: string
  target: string
}

/** Written ports as rows, one per port. */
export function portRows(text: string): PortRow[] {
  return (parsePortPairs(text) ?? []).map((each) => ({
    published: String(each.published),
    target: String(each.target),
  }))
}

/** Rows as written ports, leaving out a row with both boxes empty. */
export function portRowsText(rows: readonly PortRow[]): string {
  return rows
    .filter((row) => row.published.trim() || row.target.trim())
    .map((row) => `${row.published.trim()}:${row.target.trim()}`)
    .join(', ')
}
