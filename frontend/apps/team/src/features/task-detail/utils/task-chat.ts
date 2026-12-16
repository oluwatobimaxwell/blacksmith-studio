import type { NextStep } from './derive-next-step'

/** Where the ticket's chat is, when it is shown beside another chat: a way to put the ticket in that one, named. */
export interface TaskChat {
  label: string
  add: () => void
}

/** The next step with its chat button saying where the chat goes: into the chat beside it, rather than the ticket's
 *  own studio. Any other step is as it was. */
export function stepInChat(step: NextStep | null, chat: TaskChat | undefined): NextStep | null {
  if (!step || !chat) return step
  return step.action === 'open-run-studio' ? { ...step, actionLabel: chat.label } : step
}
