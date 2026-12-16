import type { Scene } from './scene'
import { securityFixScene } from './security-fix'
import { securityScanScene } from './security-scan'

/** The Security center scanning this morning's push in a chat's Security tab: the scan finds the Stripe key and the raw
 *  SQL, Amara drops both on the chat, and the agent fixes them and opens the pull request. */
export function securityScanFixScene(): Scene {
  const { security, start } = securityScanScene()
  // The fix scene changes its own sessions when the pull request opens, so the scan is added to that same scene.
  return Object.assign(securityFixScene(), { security, start })
}
