import type { EnvironmentGlance } from '@blacksmith/api'
import type { LiveDotIntent } from '@blacksmith/ui-kit'
import { environmentHealth } from '@blacksmith/common/environments'

/** How an environment stands, in one word: down, needing someone, up, or not deployed yet. */
export type EnvironmentStanding = 'down' | 'attention' | 'up' | 'idle'

export interface EnvironmentReading {
  standing: EnvironmentStanding
  /** Its status in a word: "Live", "Down", "Not deployed". */
  label: string
}

/** One environment's reading, from the same health rules every environment page uses. */
export function environmentStanding(environment: EnvironmentGlance): EnvironmentReading {
  const { status, needsAction } = environmentHealth(environment)
  if (status.dot === 'danger') return { standing: 'down', label: status.label }
  if (status.dot === 'warning' || needsAction) return { standing: 'attention', label: status.label }
  if (status.dot) return { standing: 'up', label: status.label }
  return { standing: 'idle', label: status.label }
}

/** How each standing reads in a tally, worst first: its words and its dot, none for an environment not deployed. */
export const ENVIRONMENT_STANDING_LOOK: Record<EnvironmentStanding, { label: string; dot: LiveDotIntent | null }> = {
  down: { label: 'Down', dot: 'danger' },
  attention: { label: 'To check', dot: 'warning' },
  up: { label: 'Up', dot: 'success' },
  idle: { label: 'Not deployed', dot: null },
}

/** Each standing, worst first. */
export const ENVIRONMENT_STANDINGS = Object.keys(ENVIRONMENT_STANDING_LOOK) as EnvironmentStanding[]
