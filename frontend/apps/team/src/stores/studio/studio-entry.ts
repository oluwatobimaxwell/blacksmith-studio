/** What a history entry the studio is on keeps of it: the chat, and where it was, by its place's key. */
interface StudioEntry {
  studio: { chatId: string; place: string }
}

const isStudioEntry = (state: unknown): state is StudioEntry =>
  typeof state === 'object' && state !== null && 'studio' in state

/** The place a history entry keeps for a chat; null when it keeps none, or another chat's. */
export function placeKeptIn(state: unknown, chatId: string): string | null {
  return isStudioEntry(state) && state.studio.chatId === chatId ? state.studio.place : null
}

/** A history entry's state, keeping where a chat is, and whatever else it held. */
export function withPlace(state: unknown, chatId: string, place: string): StudioEntry {
  const held = typeof state === 'object' && state !== null ? state : {}
  return { ...held, studio: { chatId, place } }
}
