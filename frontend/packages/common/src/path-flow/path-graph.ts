import type { ComponentType } from 'react'
import type { LucideIcon } from 'lucide-react'

export interface PathStop {
  id: string
  title: string
  line: string
  icon: LucideIcon
  x: number
  y: number
  /** A measure drawn under the stop, filled as far as the way being walked takes it once the stop is lit. */
  meter?: ComponentType<{ reach: number }>
}

export interface PathLink {
  id: string
  source: string
  target: string
}

/** A stop on one way down: how far its meter fills, and what it is called when it differs. */
export interface StopOnWalk {
  reach?: number
  title?: string
}

/** One way down the path: what it lights, one step at a time; a step naming several stops lights them together.
 *  A link lights once both its ends have. */
export interface PathWalk {
  stops: (string | string[])[]
  /** What is particular to a stop on this way down, by the stop's id. */
  at?: Record<string, StopOnWalk>
}

/** A path to draw and walk: its stops, the links between them, and the ways down it, walked in turn. */
export interface PathGraph {
  stops: PathStop[]
  links: PathLink[]
  walks: PathWalk[]
}

export const NODE_WIDTH = 210
