import { z } from 'zod'

/**
 * What the app socket carries, validated rather than asserted.
 *
 * Every existing socket parses with `JSON.parse(...) as SomeInterface`
 * — a cast, which checks nothing. A malformed frame then reaches a
 * reducer as a well-typed lie. `zod` was already a dependency and
 * simply unused on this path.
 *
 * Two shapes travel here and they are not the same thing:
 *
 *   - a **reply** answers something this client asked, correlated by
 *     `request_id`;
 *   - an **event** is pushed unprompted to a subscription, correlated
 *     to nothing.
 *
 * They are distinguished by the presence of `request_id`, which is
 * what the backend's `AsyncAPIConsumer` puts on replies and nothing
 * else.
 */

export const replySchema = z.object({
  action: z.string(),
  request_id: z.union([z.number(), z.string()]),
  response_status: z.number(),
  errors: z.array(z.string()).default([]),
  data: z.unknown().nullable().optional(),
})

export const eventSchema = z
  .object({ type: z.string() })
  // Events are flat — `type` alongside the payload — because that is
  // the shape every existing client handler already reads, and this
  // change is not the moment to move them all.
  .passthrough()

export type Reply = z.infer<typeof replySchema>
export type RealtimeEvent = z.infer<typeof eventSchema>

export type Frame = { kind: 'reply'; reply: Reply } | { kind: 'event'; event: RealtimeEvent }

/**
 * Read one inbound message, or `null` if it is not something we
 * understand. Never throws: a bad frame is the server's problem and
 * must not take down the socket that reported it.
 */
export function readFrame(raw: unknown): Frame | null {
  if (typeof raw !== 'string') return null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }

  const reply = replySchema.safeParse(parsed)
  if (reply.success) return { kind: 'reply', reply: reply.data }

  const event = eventSchema.safeParse(parsed)
  if (event.success) return { kind: 'event', event: event.data }

  return null
}

/** Streams a client may subscribe to. Mirrors `apps.realtime.streams`. */
export const Stream = {
  Project: 'project',
  Inbox: 'inbox',
} as const

export type Stream = (typeof Stream)[keyof typeof Stream]

/** The close code the server sends when the token will not authenticate.
 *  Distinct from a transport drop, and must not be retried blindly —
 *  that is the loop this replaces. */
export const CLOSE_UNAUTHENTICATED = 4401
