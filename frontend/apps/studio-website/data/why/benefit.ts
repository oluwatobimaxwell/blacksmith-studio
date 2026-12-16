import type { LucideIcon } from 'lucide-react'
import type { Wallpaper } from '@/lib/backdrops'
import type { WhyPart } from './why-part'

/** One thing a team gets from the studio, at a glance: what it is, in a line, and the part of the page that says more. */
export interface Benefit {
  part: WhyPart
  title: string
  body: string
  icon: LucideIcon
  wallpaper: Wallpaper
}
