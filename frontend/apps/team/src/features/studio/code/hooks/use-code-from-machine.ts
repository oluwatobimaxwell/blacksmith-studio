import { chatWorkEndpoints, type ChatTarget } from '@/api/hooks/chat'
import { appSourceKeys } from '@/api/hooks/apps'
import { chatAppsKeys } from '@/api/hooks/project-sessions'
import { useReadAgainOnChatEvent } from './use-read-again-on-chat-event'

/** The files, the file open and the change are read again whenever the sandbox's tree is, after each reply, so the
 *  Code and Changes pages show what the teammate wrote before it is pushed; a Studio app's whenever the chat saves it,
 *  after each reply and each hand save; and the chat's apps whenever they change, as when the agent makes one. */
export function useCodeFromMachine(projectId: string, target: ChatTarget) {
  useReadAgainOnChatEvent(projectId, target, 'machine_code', () => chatWorkEndpoints(target).codeKeys)
  useReadAgainOnChatEvent(projectId, target, 'app_saved', (event) => appSourceKeys(event.app_id))
  useReadAgainOnChatEvent(projectId, target, 'apps_changed', () =>
    target.kind === 'session' ? chatAppsKeys(target.sessionId) : [],
  )
}
