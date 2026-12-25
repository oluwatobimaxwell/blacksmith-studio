/** `raw` when it is one of `values`, else `fallback`: a value read from the address, narrowed to the ones allowed. */
export function oneOf<T extends string>(values: readonly T[], raw: string | undefined, fallback: T): T {
  return values.includes(raw as T) ? (raw as T) : fallback
}
