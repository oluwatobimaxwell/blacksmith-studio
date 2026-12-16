import type { ChannelMessage } from './types'
import { EventType } from './event-type'
import { appendCapped } from './utils/append-capped'

/** How many of each event type a channel keeps. */
const PER_EVENT = 500

/**
 * Fewer for the event types whose messages are whole snapshots (a sprint's
 * every ticket, the paragraph an agent is writing): a late listener wants the
 * newest, and five hundred of them is memory the browser cannot give back.
 */
const PER_EVENT_OF: Partial<Record<string, number>> = {
  [EventType.TaskLive]: 50,
  [EventType.TaskTyping]: 20,
  [EventType.ConversationTyping]: 20,
  [EventType.TaskOutput]: 50,
  [EventType.Deploy]: 20,
  [EventType.DeployLog]: 20,
  [EventType.Runtime]: 1,
  [EventType.RuntimeLog]: 20,
  [EventType.Infrastructure]: 20,
  [EventType.MachineSample]: 20,
  [EventType.MachineDisk]: 5,
  [EventType.Placement]: 20,
  [EventType.Environment]: 1,
  [EventType.Notice]: 1,
  [EventType.Badges]: 1,
  [EventType.Document]: 1,
  [EventType.ServerCommand]: 20,
  [EventType.RunUsage]: 1,
  [EventType.Job]: 1,
  [EventType.ProjectSession]: 1,
  [EventType.Codebase]: 1,
  [EventType.DevelopmentPlan]: 1,
  [EventType.Interview]: 1,
  [EventType.Preview]: 1,
  [EventType.PreviewLog]: 20,
  [EventType.PreviewServices]: 1,
}

/**
 * What each joined channel has said since it was joined, newest last, kept
 * per event type so a chatty one cannot push the others out. A listener that
 * arrives late starts from here rather than from nothing.
 */
export class ChannelHistory {
  private readonly byChannel = new Map<string, Map<string, ChannelMessage[]>>()

  constructor(
    private readonly perEvent = PER_EVENT,
    private readonly perEventOf: Partial<Record<string, number>> = PER_EVENT_OF,
  ) {}

  add(message: ChannelMessage): void {
    let events = this.byChannel.get(message.channel)
    if (!events) {
      events = new Map()
      this.byChannel.set(message.channel, events)
    }
    const cap = this.perEventOf[message.event] ?? this.perEvent
    events.set(message.event, appendCapped(events.get(message.event) ?? [], message, cap))
  }

  of(channel: string, event: string): readonly ChannelMessage[] {
    return this.byChannel.get(channel)?.get(event) ?? []
  }

  /** Once the channel is left, what it said stops being the whole story. */
  forget(channel: string): void {
    this.byChannel.delete(channel)
  }
}
