import { screenErrorOf } from '../protocol/app-screen-error.js'
import { BridgeMethod } from '../protocol/bridge-method.js'
import { rpcNotice } from '../protocol/rpc.js'
import { postToStudio } from './post-to-studio.js'

/** Tells Studio an error took the whole screen down, so it shows what happened in the screen's place. Needs no
 *  connection, so it works for an error before the screen connects too; outside a frame, it says nothing. */
export function reportCrash(error: unknown) {
  if (typeof window === 'undefined' || window.parent === window) return
  postToStudio(window.parent, rpcNotice(BridgeMethod.Error, screenErrorOf(error, false)))
}
