import { Building2, Hammer, Rocket } from 'lucide-react'
import { ARCHETYPE_LABEL } from '../utils'
import type { ArchetypeEnum } from '@blacksmith/api'

export interface ArchetypeOption {
  value: ArchetypeEnum
  title: string
  description: string
  icon: React.ReactNode
}

/** The three apprenticeship archetypes, shared by project creation
 * (setup) and the join entrance so both offer the same choices and
 * copy. */
export const ARCHETYPE_OPTIONS: ArchetypeOption[] = [
  {
    value: 'startup-senior',
    title: ARCHETYPE_LABEL['startup-senior'],
    description:
      'The engineer a founder trusts to ship the first version. You work across the whole stack, decide what is good enough, and keep going when nobody has written the spec.',
    icon: <Rocket size={14} aria-hidden />,
  },
  {
    value: 'big-tech-senior',
    title: ARCHETYPE_LABEL['big-tech-senior'],
    description:
      'The engineer who passes a senior interview at a big company. You design systems that hold up as they grow, write your thinking down before you build, and go deep rather than fast.',
    icon: <Building2 size={14} aria-hidden />,
  },
  {
    value: 'craft-senior',
    title: ARCHETYPE_LABEL['craft-senior'],
    description:
      'The engineer whose code other people copy. You care how a thing is built, not only that it works, and your reviews teach the person who wrote it.',
    icon: <Hammer size={14} aria-hidden />,
  },
]
