import { SERVERS_SEGMENT, environmentSectionHref } from './environment-sections'

/** An environment's Servers, or one of its servers given its id. */
export function environmentServerHref(environmentHref: string, serverId?: string): string {
  const servers = environmentSectionHref(environmentHref, SERVERS_SEGMENT)
  return serverId ? `${servers}/${serverId}` : servers
}
