/**
 * A chat's rows with the socket's folded in, less any the socket added from before the loaded history starts, so a
 * late word on an old turn does not stand alone above pages not loaded yet. The loaded rows themselves all stay.
 */
export function withinHistory<Row extends { id: string; created_at: string }>(
  rows: Row[],
  loaded: readonly Row[],
  start: string | null,
): Row[] {
  if (start === null) return rows
  const from = Date.parse(start)
  const ids = new Set(loaded.map((row) => row.id))
  const kept = rows.filter((row) => ids.has(row.id) || Date.parse(row.created_at) > from)
  return kept.length === rows.length ? rows : kept
}
