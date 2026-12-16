import type { BadgeIntent, LiveDotIntent } from '@blacksmith/ui-kit'

/** How an environment's state colours its tile: its badge, and its edge at rest and on hover, coloured only for
 *  trouble. */
export function environmentTone(dot: LiveDotIntent | null): { badge: BadgeIntent; edge: string; hoverEdge: string } {
  if (dot === 'danger') return { badge: 'danger', edge: 'danger.line', hoverEdge: 'danger.line' }
  if (dot === 'warning') return { badge: 'warning', edge: 'warning.line', hoverEdge: 'warning.line' }
  return {
    badge: dot === 'success' ? 'success' : dot ? 'primary' : 'neutral',
    edge: 'border.subtle',
    hoverEdge: 'border',
  }
}
