import type { ProjectApp } from '@blacksmith/api'
import { useChatCodebases } from '@/api/hooks/project-sessions'
import { useChatAppEdits } from '../../run/hooks/use-chat-app-edits'
import { snipScriptUrl } from '../../design/utils/snip-setup'
import { subjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import { useAppAgentContext } from '../components/app-agent-context'
import { appAskMessage } from '../utils/app-ask-message'
import { appKeyOf } from '../utils/app-key-of'

/** Whether whoever is reading can edit the app whose tab this is, beside a code chat, and what they can do: put it on
 *  the chat, ask the chat's agent for a change to it, and see the agent at work on it. Null for anyone else, an app
 *  built in or from elsewhere, and outside a code chat: which apps a chat can work on is the server's. */
export function useAppTabEditing(app: ProjectApp | null, subject: StudioSubject) {
  const sessionId = subject.kind === 'session' ? subject.sessionId : ''
  const key = app ? appKeyOf(app.app) : ''
  const codebase = useChatCodebases(sessionId).data?.find((each) => each.kind === 'app' && each.key === key)
  const agent = useAppAgentContext()
  const edits = useChatAppEdits(sessionId)
  if (!codebase?.id || !agent) return null
  const { id: appId, name, on_chat: isOnChat } = codebase
  /** Puts the app on the chat, where it is not yet, then does `then`. */
  const onChat = (then: () => void) => (isOnChat ? then() : edits.add(appId, then))
  const { ask } = agent
  return {
    appId,
    /** Where the tab's view is kept: its chat's view in the studio store, under the app's page. */
    chatId: subjectId(subject),
    page: app?.app ?? '',
    onChat,
    /** Asks the chat's agent for a change to the app; none where the reader cannot chat. */
    ask: ask
      ? (request: string, picture?: File) => onChat(() => ask(appAskMessage({ name, key }, request), picture))
      : undefined,
    /** Studio's script for picking an element on the screen: only where a pick can be asked about. */
    pickScript: ask ? snipScriptUrl(window.location.origin) : undefined,
    /** The chat's agent at work on this app now, framed round its tab. */
    atWork: agent.atWorkOn === key ? agent : null,
  }
}

export type AppTabEditing = NonNullable<ReturnType<typeof useAppTabEditing>>
