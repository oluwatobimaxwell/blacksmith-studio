/** A generated key without its query: matches every read of the endpoint, whichever file, path or push. */
export function withoutQuery([head]: readonly unknown[]): unknown[] {
  const { query: _anyQuery, ...rest } = head as { query?: unknown }
  return [rest]
}

/** A generated key named by its endpoint and the owner's id alone: matches that owner's reads of it, whichever item. */
export function ownerOnly([head]: readonly unknown[], id: string): unknown[] {
  const { _id } = head as { _id: string }
  return [{ _id, path: { id } }]
}
