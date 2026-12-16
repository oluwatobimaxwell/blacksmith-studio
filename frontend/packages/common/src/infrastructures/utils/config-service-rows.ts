import type { ServiceTuning } from './environment-overrides-draft'

const EMPTY = { replicas: '', cpus: '', memory: '', ports: null, autoPorts: false }

/** A row for each service the Compose file names, in its order, keeping what each row already holds; then a row the
 *  file no longer names, while it still holds something, so nothing set is lost unseen. */
export function withServiceRows(rows: readonly ServiceTuning[], names: readonly string[]): ServiceTuning[] {
  const held = new Map(rows.map((row) => [row.name, row]))
  const listed = names.map((name) => held.get(name) ?? { name, ...EMPTY })
  const kept = rows.filter(
    (row) =>
      !names.includes(row.name) && (row.replicas || row.cpus || row.memory || row.ports !== null || row.autoPorts),
  )
  return [...listed, ...kept]
}

/** Whether two lists of rows hold the same. */
export function sameRows(left: readonly ServiceTuning[], right: readonly ServiceTuning[]): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}
