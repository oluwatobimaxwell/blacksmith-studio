import { SECURITY_FIX_SPEC, SECURITY_SESSION_ID } from '../ledger/chats/security-fix'
import { SECURITY_SESSION } from '../ledger/sessions/security'
import { liveTurnScene } from './live-turn'
import { pullRequestBeats } from './pull-request-beats'
import type { Scene } from './scene'

const OWNER = { task_id: null, session_id: SECURITY_SESSION_ID }

/** A new chat with the Security tab beside it: Amara drops two threats on it, and the agent fixes both on a branch of
 *  their own and opens the pull request. */
export function securityFixScene(): Scene {
  const [ask] = SECURITY_FIX_SPEC.turns
  const scene = liveTurnScene({
    chatId: SECURITY_SESSION_ID,
    owner: OWNER,
    spec: { ...SECURITY_FIX_SPEC, turns: ask ? [ask] : [], pr: undefined },
    steps: ask?.steps ?? [],
    outputs: SECURITY_FIX_SPEC.outputs ?? {},
    after: (chat) =>
      pullRequestBeats({
        chat,
        owner: OWNER,
        spec: SECURITY_FIX_SPEC,
        onOpened: () => (scene.sessions = [SECURITY_SESSION]),
      }),
  })
  // Until its pull request opens, the chat has no branch.
  scene.sessions = [{ ...SECURITY_SESSION, branch: '', github_pr_number: null, github_pr_url: '' }]
  return scene
}
