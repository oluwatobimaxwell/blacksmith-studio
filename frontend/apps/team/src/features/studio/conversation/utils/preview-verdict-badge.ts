import type { BadgeIntent } from '@blacksmith/ui-kit'
import type { PreviewVerdict } from './preview-verdict'

/** What the preview check found, as its card's badge says it. */
export function previewVerdictBadge(verdict: PreviewVerdict): { label: string; intent: BadgeIntent } {
  switch (verdict.kind) {
    case 'shown':
      return { label: 'Can be shown', intent: 'success' }
    case 'refused':
      return { label: 'Refuses the frame', intent: 'danger' }
    case 'down':
      return { label: 'Not answering', intent: 'danger' }
    default:
      return { label: 'No site yet', intent: 'neutral' }
  }
}
