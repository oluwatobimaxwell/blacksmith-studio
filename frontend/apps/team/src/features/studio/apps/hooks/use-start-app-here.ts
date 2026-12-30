import type { ChatTarget } from '@/api/hooks/chat'
import { useToast } from '@blacksmith/ui-kit'
import { useChatAppEdits } from '../../run/hooks/use-chat-app-edits'
import { useAppAgentContext } from '../components/app-agent-context'
import { startAppMessage } from '../utils/start-app-message'
import { startAppToast } from '../utils/start-app-toast'

/** Where a dev install's app can be started from its tab: the code chat it is open in, for its developer. */
export interface RunHere {
  target: Extract<ChatTarget, { kind: 'session' }>
  /** The workspace's own app it is a dev install of. */
  sourceApp: string
  name: string
}

/** Starting a dev install's app in the chat its tab is open in: the app added to the chat, whose `dev` the server
 *  starts now while the chat's machine is up. When it is not, the chat has ended or sleeps, so it is asked in a message
 *  to start the app, which wakes it; one who cannot chat is told the app waits for the chat to work again. */
export function useStartAppHere({ target, sourceApp, name }: RunHere) {
  const edits = useChatAppEdits(target.sessionId)
  const ask = useAppAgentContext()?.ask
  const toast = useToast()
  return {
    isStarting: edits.isPending,
    start: () =>
      edits.add(sourceApp, (added) => {
        const wakes = !!added && !added.dev_started && !!ask
        if (wakes) ask(startAppMessage(name))
        toast(startAppToast(name, added?.dev_started ? 'now' : wakes ? 'wakes' : 'waits'))
      }),
  }
}
