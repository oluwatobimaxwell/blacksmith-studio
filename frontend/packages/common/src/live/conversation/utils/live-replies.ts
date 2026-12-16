import type { ChannelMessage } from '../../../realtime'
import type { ConversationTypingEvent, LiveReply } from '../types'

/** The replies being written right now, one per run, oldest first. Only the
 *  server's word counts: a participant can send on the channel too. */
export function liveReplies(messages: readonly ChannelMessage<ConversationTypingEvent>[]): LiveReply[] {
  const byRun = new Map<string, LiveReply>()
  for (const { data, sender } of messages) {
    if (sender !== null) continue
    byRun.delete(data.run_id)
    if (data.text) byRun.set(data.run_id, { runId: data.run_id, agentSlug: data.agent_slug, text: data.text })
  }
  return [...byRun.values()]
}
