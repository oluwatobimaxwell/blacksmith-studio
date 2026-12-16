/** Fields a message's data must equal to be kept, e.g. `{ task_id: id }`. */
export type ChannelWhere = Readonly<Record<string, string | number>>

/** Whether a message's data has every value `where` asks for; any data for none. */
export function matchesWhere(data: unknown, where: ChannelWhere | undefined): boolean {
  if (!where) return true
  const record = data as Record<string, unknown> | null
  return !!record && Object.entries(where).every(([field, value]) => record[field] === value)
}
