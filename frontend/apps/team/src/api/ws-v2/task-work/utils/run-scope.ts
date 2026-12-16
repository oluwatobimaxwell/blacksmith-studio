/** Which chat's runs and messages to read from the project's channel: a ticket's, or a project session's. Doubles as
 *  the socket's `where`, so only that chat's events are kept. */
export type RunScope = { task_id: string } | { session_id: string }

/** Whether an event belongs to the chat `scope` names. */
export function inScope(data: object, scope: RunScope): boolean {
  return Object.entries(scope).every(([field, id]) => (data as Record<string, unknown>)[field] === id)
}

/** The same chat, as one value to compare: a changed scope means starting the fold again. */
export function scopeKey(scope: RunScope): string {
  return Object.entries(scope)
    .map(([field, id]) => `${field}:${id}`)
    .join()
}
