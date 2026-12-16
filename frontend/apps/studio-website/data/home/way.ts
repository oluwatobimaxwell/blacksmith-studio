import type { LucideIcon } from 'lucide-react'
import type { Wallpaper } from '@/lib/backdrops'

/** One way to use Blacksmith Studio: what it is, where it stands, and the one thing to do next. */
export interface Way {
  name: string
  /** Where it stands, said beside the name. */
  status: string
  /** Open to use now, shown lit. */
  isLive: boolean
  body: string
  icon: LucideIcon
  wallpaper: Wallpaper
  action: { label: string; href: string }
}
