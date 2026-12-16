import { z } from 'zod'
import { EventType } from './event-type'

export const REALTIME_PATH = '/ws/v2/'

export const CLOSE_UNAUTHENTICATED = 4401

const readyFrame = z.object({
  type: z.literal('ready'),
  channels: z.array(z.string()).default([]),
})

const okFrame = z.object({
  type: z.literal('ok'),
  ref: z.string().nullable().optional(),
  channel: z.string().optional(),
})

const errorFrame = z.object({
  type: z.literal('error'),
  ref: z.string().nullable().optional(),
  channel: z.string().optional(),
  detail: z.string(),
})

const messageFrame = z.object({
  type: z.literal('message'),
  channel: z.string(),
  // A type this client does not know yet is dropped, not delivered untyped.
  event: z.enum(Object.values(EventType) as [EventType, ...EventType[]]),
  data: z.unknown(),
  sender: z.number().nullable(),
})

export const serverFrame = z.discriminatedUnion('type', [readyFrame, okFrame, errorFrame, messageFrame])

export type ServerFrame = z.infer<typeof serverFrame>

export type ClientRequest =
  | { type: 'join'; channel: string }
  | { type: 'leave'; channel: string }
  | { type: 'send'; channel: string; event: EventType; data?: unknown }
  /** This tab is visible and in use: the person is here, so what waits on them need not be emailed. */
  | { type: 'here' }

/** One inbound frame, or `null` if it is not one we understand. Never throws. */
export function readFrame(raw: unknown): ServerFrame | null {
  if (typeof raw !== 'string') return null
  try {
    const parsed = serverFrame.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
