/** Nothing has been said in the chat yet, once it has loaded: the empty state, with nothing above it to say. */
export function isChatUnstarted(chat: { items: readonly unknown[]; isLoading: boolean }): boolean {
  return chat.items.length === 0 && !chat.isLoading
}
