import { buildWsUrl, getTokenProvider } from '@blacksmith/api'
import { REALTIME_PATH } from '../protocol'
import { RealtimeClient } from '../realtime-client'

export function createDefaultClient(onUnauthenticated?: () => void): RealtimeClient {
  return new RealtimeClient({
    url: async () => buildWsUrl(REALTIME_PATH, (await getTokenProvider()()) ?? undefined),
    onUnauthenticated,
  })
}
