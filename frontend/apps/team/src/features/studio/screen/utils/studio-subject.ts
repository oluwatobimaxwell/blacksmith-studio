import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { plainChatDraftId } from '@/features/studio-panel/utils/panel-keys'

/** What a studio is on: a ticket's chat, a code chat, or a plain chat with the agent. The tabs, the side and the view
 *  kept in the studio store are its; runs and the code speak `ChatTarget`, which a plain chat has none of. */
export type StudioSubject = ChatTarget | { kind: 'chat'; projectId: string; chatId: string }

export function plainChatSubject(projectId: string, chatId: string): StudioSubject {
  return { kind: 'chat', projectId, chatId }
}

/** The id its view is kept by in the studio store. */
export function subjectId(subject: StudioSubject): string {
  return subject.kind === 'chat' ? subject.chatId : chatOwnerId(subject)
}

/** Whose draft its box shows. */
export function subjectDraftId(subject: StudioSubject): string {
  return subject.kind === 'chat' ? plainChatDraftId(subject.chatId) : chatOwnerId(subject)
}

/** Its project; '' for a ticket's chat, which reads the project's from elsewhere. */
export function subjectProjectId(subject: StudioSubject): string {
  return subject.kind === 'task' ? '' : subject.projectId
}

/** Its run and code target; none for a plain chat. */
export function subjectTarget(subject: StudioSubject): ChatTarget | null {
  return subject.kind === 'chat' ? null : subject
}
