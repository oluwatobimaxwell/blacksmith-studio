import type { RailBadge } from '@/shared/components/studio-frame'
import type { PrimaryNavBadge } from '../hooks/use-primary-nav-badges'

/** A page's count on the rail, and its name with what the count means, since the number itself is not read out. */
export function railBadgeOf(label: string, badge: PrimaryNavBadge | undefined): { label: string; badge?: RailBadge } {
  if (!badge) return { label }
  return { label: `${label}: ${badge.label}`, badge: { count: badge.count, tone: badge.tone } }
}
