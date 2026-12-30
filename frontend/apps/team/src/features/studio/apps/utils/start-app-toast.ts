/** How a dev app added to a chat starts: now on its running machine, with the chat woken by a message, or once the
 *  chat works again. */
export type AppStart = 'now' | 'wakes' | 'waits'

const DESCRIPTIONS: Record<AppStart, string> = {
  now: 'It opens here once it runs.',
  wakes: 'The chat is starting again, and the app opens here once it runs.',
  waits: 'It starts when the chat next works.',
}

/** What starting a dev app in a chat says, by how it starts. */
export function startAppToast(name: string, start: AppStart) {
  return { intent: 'success' as const, title: `Starting ${name} in this chat`, description: DESCRIPTIONS[start] }
}
