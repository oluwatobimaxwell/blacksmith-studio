import type { ChatViewHandle, InfrastructuresChatView } from '../../chat-view'

/** A route's `handle` naming an environment's page in Infrastructures, and the server whose page is open. */
export function infrastructuresChatView(page?: InfrastructuresChatView['page']): ChatViewHandle {
  return {
    chatView: (params) =>
      params.environmentId
        ? {
            kind: 'infrastructures',
            environment: params.environmentId,
            ...(page && { page }),
            ...(params.serverId && { server: params.serverId }),
          }
        : undefined,
  }
}
