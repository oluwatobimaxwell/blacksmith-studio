import type { ComponentType } from 'react'
import type { ComposeIntent } from '../../hooks'

interface IconProps {
  size?: number
  strokeWidth?: number
  'aria-hidden'?: boolean
}

/** `goto` reaches a place; `new` starts something there. */
export type CommandVerb = 'goto' | 'new'

export const VERB_LABEL: Record<CommandVerb, string> = {
  goto: 'Go to',
  new: 'Create',
}

/** A destination, before the current workspace and project fill it in. */
export interface CommandSpec {
  id: string
  /** Named as the reader would name it, not as the route spells it. */
  label: string
  path: string
  icon: ComponentType<IconProps>
  /** Offered only while a project is open — the path needs its id. */
  needsProject?: boolean
  /** Tells the destination to open its composer on arrival. */
  compose?: ComposeIntent
}

/** A spec with its href resolved against where the reader is. */
export interface PaletteCommand {
  id: string
  verb: CommandVerb
  label: string
  href: string
  icon: ComponentType<IconProps>
}
