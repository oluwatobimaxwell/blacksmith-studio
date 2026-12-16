/**
 * What the studio and the snip agent in a framed page say to each other over `postMessage`. Shared by both sides, so
 * a message one sends is one the other reads. Bump `SNIP_PROTOCOL` when a message changes shape.
 */

export const SNIP_SOURCE = 'blacksmith-snip'
export const SNIP_PROTOCOL = 1

/** An area of the framed page's viewport, in its CSS pixels. */
export interface SnipArea {
  x: number
  y: number
  width: number
  height: number
}

/** What the agent can do for the studio: draw an area, let the reviewer pick an element, and follow elements on the
 *  page for pins placed on them. */
export type SnipAbility = 'area' | 'element' | 'track'

/** An element the reviewer picked: where to find it, what it says, its size, and the component that drew it when the
 *  page's build still names them. */
export interface PickedElement {
  selector: string
  text: string
  width: number
  height: number
  component: string
}

/** Why a pick ended with nothing: the reviewer pressed Escape in the page. */
export const PICK_CANCELLED = 'cancelled'

export type StudioMessage =
  | { type: 'hello' }
  | { type: 'snip'; id: string; area: SnipArea }
  | { type: 'pick'; id: string }
  | { type: 'unpick'; id: string }
  | { type: 'track'; selectors: string[] }
  | { type: 'reveal'; selector: string }

export type AgentMessage =
  | { type: 'ready'; href: string; dpr: number; can: SnipAbility[] }
  | { type: 'navigated'; href: string }
  | { type: 'snipped'; id: string; png: ArrayBuffer; area: SnipArea }
  | { type: 'picked'; id: string; png: ArrayBuffer; area: SnipArea; element: PickedElement }
  | { type: 'failed'; id: string; reason: string }
  | { type: 'boxes'; boxes: Record<string, SnipArea | null> }

type Envelope<T> = T & { source: typeof SNIP_SOURCE; v: typeof SNIP_PROTOCOL }

/** A message, put in the envelope both sides look for. */
export function envelope<T extends StudioMessage | AgentMessage>(message: T): Envelope<T> {
  return { ...message, source: SNIP_SOURCE, v: SNIP_PROTOCOL }
}

function isEnvelope(data: unknown): data is Envelope<{ type: string }> {
  const value = data as Partial<Envelope<{ type: string }>> | null
  return (
    typeof value === 'object' &&
    value !== null &&
    value.source === SNIP_SOURCE &&
    value.v === SNIP_PROTOCOL &&
    typeof value.type === 'string'
  )
}

/** A message from the studio, or null for anything else that arrives at the page. */
export function readStudioMessage(data: unknown): StudioMessage | null {
  if (!isEnvelope(data)) return null
  return ['hello', 'snip', 'pick', 'unpick', 'track', 'reveal'].includes(data.type)
    ? (data as unknown as StudioMessage)
    : null
}

/** A message from the agent, or null for anything else that arrives at the studio. */
export function readAgentMessage(data: unknown): AgentMessage | null {
  if (!isEnvelope(data)) return null
  return ['ready', 'navigated', 'snipped', 'picked', 'failed', 'boxes'].includes(data.type)
    ? (data as unknown as AgentMessage)
    : null
}
