import type { TaskMessage } from '@blacksmith/api'
import { docsInMessage, type MessageDoc } from '@blacksmith/common/docs-screen'

/** The artifacts handed to the chat in its messages, the latest first, each once. */
export function chatArtifacts(messages: readonly TaskMessage[]): MessageDoc[] {
  const handed = new Map<string, MessageDoc>()
  for (const message of [...messages].reverse()) {
    for (const doc of docsInMessage(message.body).docs) {
      const key = doc.path ?? doc.to ?? doc.title
      if (!handed.has(key)) handed.set(key, doc)
    }
  }
  return [...handed.values()]
}
