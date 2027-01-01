import {
  appOverlayOf,
  appScreenErrorOf,
  BridgeMethod,
  type AppOverlay,
  type AppScreenError,
  type RpcMessage,
} from '@blacksmith/apps-sdk/protocol'

/** Who hears what a screen tells Studio unasked. */
export interface AppScreenNotices {
  /** One of its drawers or dialogs opened or closed. */
  onOverlay: (overlay: AppOverlay) => void
  /** It hit an error: one it shows its own page for, or one that took it down. */
  onError: (error: AppScreenError) => void
}

/** Hands a notice from a screen to whoever hears its kind; one Studio does not know, or that says nothing usable, is
 *  dropped. */
export function hearNotice(said: RpcMessage, notices: AppScreenNotices): void {
  if (said.method === BridgeMethod.Overlay) return notices.onOverlay(appOverlayOf(said.params))
  if (said.method !== BridgeMethod.Error) return
  const error = appScreenErrorOf(said.params)
  if (error) notices.onError(error)
}
