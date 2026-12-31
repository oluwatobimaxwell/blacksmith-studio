import type { RpcMessage } from '../protocol/rpc.js'

/** Sends a message to Studio's page around the screen: the one way the screen speaks to it. */
export function postToStudio(parent: Pick<Window, 'postMessage'>, message: RpcMessage) {
  parent.postMessage(message, '*')
}
