/** Whether a chat matches what was typed: any of its fields, any case; every chat for nothing typed. */
export function chatMatches(fields: readonly string[], query: string): boolean {
  const needle = query.trim().toLowerCase()
  return !needle || fields.some((field) => field.toLowerCase().includes(needle))
}
