const CHOSE = 'I choose: '

/** What a message chose, when it is the answer a click on an option sent, before questions were answered inside the
 *  reply. Older chats still hold these. */
export function choiceOf(message: string | undefined): string | null {
  return message?.startsWith(CHOSE) ? message.slice(CHOSE.length).trim() || null : null
}
