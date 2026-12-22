import type { HeadlinePart } from '@/shared/components/headline-parts'
import type { RailAlert } from '@/shared/components/studio-frame'
import { headlineWorst } from './headline-worst'
import type { ProjectHealth } from './project-health'

/** How the project stands when it wants a look, in its colour and words: "Needs attention: 3 high threats open";
 *  nothing while it is healthy. */
export function projectAlert(health: ProjectHealth, headline: readonly HeadlinePart[]): RailAlert | undefined {
  if (health.tone === 'success') return undefined
  const worst = headlineWorst(headline)
  return { tone: health.tone, text: worst ? `${health.label}: ${worst}` : health.label }
}
