import type { ChannelKind } from '../channel-kind'

export function channelName(kind: ChannelKind, id: string | number): string {
  return `${kind}:${id}`
}
