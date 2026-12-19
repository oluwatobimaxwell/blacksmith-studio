import { RpcErrorCode, rpcFailure, rpcResult } from '@blacksmith/apps-sdk/protocol'
import { useToast } from '@blacksmith/ui-kit'
import { draftActions } from '@/stores'
import type { AppWrites } from '../utils/app-bridge-host'
import { APP_MESSAGE_LONGEST, appMessageOf, draftWithMessage } from '../utils/app-message'
import type { BridgeAnswer } from '../utils/bridge-answer'

/** Takes a message a screen wrote for its chat: put in the chat's box after what the person had written, never sent,
 *  so they read it and send it themselves; none where the screen may not write in this chat. */
export function useAppMessage(writes: AppWrites | undefined): BridgeAnswer | undefined {
  const toast = useToast()
  if (!writes) return undefined
  return (id, params) => {
    const message = appMessageOf(params)
    if (message === null)
      return rpcFailure(id, RpcErrorCode.InvalidParams, `A message is text of up to ${APP_MESSAGE_LONGEST} characters.`)
    draftActions.set(writes.draftId, draftWithMessage(draftActions.get(writes.draftId), message))
    toast({
      title: `${writes.appName} wrote a message for you`,
      description: 'It is in the box: read it, then send it.',
    })
    return rpcResult(id, {})
  }
}
