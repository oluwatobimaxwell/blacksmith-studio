import type { ConversationMessage } from '@blacksmith/ui-kit'
import type { LiveReply } from '../../../live'
import { agentSenderId } from '../../../utils'

/** Replies still being written, as the messages they will become: shown
 *  pending, under whoever is writing them, after everything said so far. */
export function liveReplyMessages(replies: LiveReply[], at: string): ConversationMessage[] {
  return replies.map((reply) => ({
    id: `live-${reply.runId}`,
    senderId: agentSenderId(reply.agentSlug),
    createdAt: at,
    contentBlocks: [{ type: 'text', text: reply.text }],
    isPending: true,
  }))
}
