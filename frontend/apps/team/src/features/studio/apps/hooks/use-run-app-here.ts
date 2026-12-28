import { useToast } from '@blacksmith/ui-kit'
import { useChatAppEdits } from '../../run/hooks/use-chat-app-edits'
import type { StudioSubject } from '../../screen/utils/studio-subject'

/** Running a dev install's app in the chat its tab is open in: the app added to the chat, which starts its `dev` there
 *  now when the chat's machine is up, or at its next message. Null outside a code chat, or for an app the viewer may not
 *  run. */
export function useRunAppHere(subject: StudioSubject, sourceApp: string | null, name: string) {
  const sessionId = subject.kind === 'session' ? subject.sessionId : ''
  const edits = useChatAppEdits(sessionId)
  const toast = useToast()
  if (!sessionId || !sourceApp) return null
  return {
    isStarting: edits.isPending,
    run: () =>
      edits.add(sourceApp, () =>
        toast({
          intent: 'success',
          title: `Starting ${name} in this chat`,
          description: 'It opens here once it runs. If the chat is asleep, it starts with your next message.',
        }),
      ),
  }
}
