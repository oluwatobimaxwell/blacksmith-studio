import type { IncomingMessage } from 'node:http'

/** One of a request's headers, its first value; '' for none. */
export function headerOf(incoming: IncomingMessage, name: string): string {
  const value = incoming.headers[name]
  return (Array.isArray(value) ? value[0] : value) ?? ''
}
