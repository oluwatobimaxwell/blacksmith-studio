import { probeParams } from '../probe-params'
import type { Scene } from './scene'
import { branchDeployScene } from './branch-deploy'
import { codebaseChatScene } from './codebase-chat'
import { deployFixScene } from './deploy-fix'
import { deployScene } from './deploy'
import { securityFixScene } from './security-fix'
import { securityScanFixScene } from './security-scan-fix'
import { securityScanScene } from './security-scan'
import { sentryCallScene } from './sentry-call'
import { sprintTicketsScene } from './sprint-tickets'
import { ticketTurnScene } from './ticket-turn'

/** Every recording's scene, by the name the address gives it. */
const SCENES = new Map<string, () => Scene>(
  Object.entries({
    'ticket-turn': ticketTurnScene,
    'security-scan': securityScanScene,
    'codebase-chat': codebaseChatScene,
    'sentry-call': sentryCallScene,
    deploy: deployScene,
    'deploy-fix': deployFixScene,
    'branch-deploy': branchDeployScene,
    'security-fix': securityFixScene,
    'security-scan-fix': securityScanFixScene,
    'sprint-tickets': sprintTicketsScene,
  }),
)

let active: Scene | null | undefined

/** The scene the address asks for, made once for the page; none for a still. */
export function activeScene(): Scene | null {
  if (active === undefined) {
    const make = SCENES.get(probeParams().scene)
    active = typeof make === 'function' ? make() : null
  }
  return active
}

/** What a chat has at its story's end, such as what its agent wrote or proposed: none while a scene plays, which starts
 *  at the story's beginning. */
export const atStoryEnd = <T>(items: T[]): T[] => (activeScene() ? [] : items)

export type { Scene } from './scene'
