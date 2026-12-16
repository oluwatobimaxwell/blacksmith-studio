import { ws } from 'msw'
import { LEDGER } from '../ledger/ids'

type Client = Parameters<Parameters<ReturnType<typeof ws.link>['addEventListener']>[1]>[0]['client']

const socketUrl = (path: string) => `${LEDGER.apiUrl.replace(/^http/, 'ws')}${path}`

/** The realtime socket the app opens, answered in the page: it says ready, takes every join, and passes on whatever
 *  a scene pushes to the channels each client joined. */
const realtime = ws.link(socketUrl('/ws/v2/'))
/** The older socket, still opened: answered so it stays quiet, and sent nothing. */
const legacy = ws.link(socketUrl('/ws/'))

const joined = new Map<Client, Set<string>>()

/** Sends one event to every open page that joined `channel`, as the server would. */
export function push(channel: string, event: string, data: unknown) {
  for (const [client, channels] of joined) {
    if (channels.has(channel)) client.send(JSON.stringify({ type: 'message', channel, event, data, sender: null }))
  }
}

export const realtimeHandlers = [
  realtime.addEventListener('connection', ({ client }) => {
    const channels = new Set<string>()
    joined.set(client, channels)
    client.send(JSON.stringify({ type: 'ready', channels: [] }))
    client.addEventListener('message', (event) => {
      const request = JSON.parse(String(event.data)) as { type: string; channel: string; ref?: string }
      if (request.type === 'join') channels.add(request.channel)
      if (request.type === 'leave') channels.delete(request.channel)
      client.send(JSON.stringify({ type: 'ok', ref: request.ref ?? null, channel: request.channel }))
    })
    client.addEventListener('close', () => joined.delete(client))
  }),
  legacy.addEventListener('connection', () => undefined),
]
