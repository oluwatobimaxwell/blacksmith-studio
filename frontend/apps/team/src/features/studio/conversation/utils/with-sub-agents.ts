import type { SubAgentItem, TimelineItem, TurnItem } from './timeline-types'

type MessageItem = Extract<TimelineItem, { type: 'message' }>

/** What Flow asked a stage agent to do, as opposed to the person's words or Flow telling the chat's own agent. */
const stageAsk = (item: TimelineItem): MessageItem | null =>
  item.type === 'message' && item.message.flow && !item.message.flow.reports ? item : null

/**
 * The chat with each stage agent's part as one entry: what Flow asked it, with the turns of the run that read it
 * folded in, until the person or Flow says something else. A brief no run has read yet takes the next turn. The stage
 * agent answering the person after that carries its part on, as an entry of its own under their message, with no ask.
 * The chat's own agent's turns stay where they are.
 */
export function withSubAgents(items: readonly TimelineItem[]): readonly TimelineItem[] {
  if (!items.some(stageAsk)) return items
  const out: TimelineItem[] = []
  let open = -1
  // The latest part Flow asked for, whose agent's answers to the person carry it on.
  let asked: SubAgentItem | null = null
  for (const item of items) {
    const ask = stageAsk(item)
    if (ask) {
      const { message } = ask
      out.push({
        type: 'sub-agent',
        id: `sub-agent:${message.id}`,
        flow: message.flow!,
        brief: message.body,
        at: message.sentAt,
        runId: message.runId,
        turns: [],
      })
      open = out.length - 1
      asked = out[open] as SubAgentItem
      continue
    }
    const group = open >= 0 ? (out[open] as SubAgentItem) : null
    if (item.type === 'turn' && group && (group.runId ?? item.sourceId) === item.sourceId) {
      out[open] = { ...group, runId: item.sourceId, turns: [...group.turns, item] }
      continue
    }
    if (item.type === 'turn' && open < 0 && asked && item.stagePart === asked.flow.role) {
      out.push(partCarriedOn(asked, item))
      open = out.length - 1
      continue
    }
    if (item.type === 'message' || item.type === 'pending') open = -1
    out.push(item)
  }
  return out
}

/** The part `asked` carried on by `turn`, its agent answering the person: the same part, asked nothing new. */
const partCarriedOn = (asked: SubAgentItem, turn: TurnItem): SubAgentItem => ({
  type: 'sub-agent',
  id: `sub-agent:${turn.id}`,
  flow: asked.flow,
  brief: '',
  at: turn.at,
  runId: turn.sourceId,
  turns: [turn],
})
