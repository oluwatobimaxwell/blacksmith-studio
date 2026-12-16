import { CODEBASE_SESSIONS, DJANGO_SPEC } from '../ledger/sessions/codebase'
import { liveTurnScene } from './live-turn'
import { pullRequestBeats } from './pull-request-beats'
import type { Scene } from './scene'

const SESSION = 'session-django'
const OWNER = { task_id: null, session_id: SESSION }
const [ask] = DJANGO_SPEC.turns

/** A new chat in the codebase studio: Amara asks for Django 5.1, the agent makes it on the chat's branch, then
 *  opens its pull request. */
export function codebaseChatScene(): Scene {
  const session = CODEBASE_SESSIONS.find((each) => each.id === SESSION)!
  const scene = liveTurnScene({
    chatId: SESSION,
    owner: OWNER,
    spec: { ...DJANGO_SPEC, turns: ask ? [ask] : [], pr: undefined },
    steps: ask?.steps ?? [],
    outputs: {
      ...DJANGO_SPEC.outputs,
      'call-pip':
        'Collecting Django==5.1.4\nCollecting django-filter==24.3\nInstalling collected packages: Django, django-filter\nSuccessfully installed Django-5.1.4 django-filter-24.3',
    },
    after: (chat) =>
      pullRequestBeats({ chat, owner: OWNER, spec: DJANGO_SPEC, onOpened: () => (scene.sessions = [session]) }),
  })
  // Until its pull request opens, the chat has none.
  scene.sessions = [{ ...session, github_pr_number: null, github_pr_url: '' }]
  return scene
}
