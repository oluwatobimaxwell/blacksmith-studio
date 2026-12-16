/** The colour a server's icon takes: green while it runs, amber while it waits to connect, none while offline. */
export function serverTint(state: string): string | undefined {
  if (state === 'online') return 'success'
  return state === 'waiting' ? 'warning' : undefined
}
