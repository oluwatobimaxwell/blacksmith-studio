import type { DeployTarget } from '@blacksmith/api'
import type { LiveDotIntent } from '@blacksmith/ui-kit'
import { environmentHealth } from '@blacksmith/common/environments'
import { environmentCost } from './environment-cost'
import { mainEnvironments } from './environment-tile'

/** How serious each dot is, the most serious first. */
const SEVERITY: LiveDotIntent[] = ['danger', 'warning']

/** The project's environments in a line and a dot: the one that costs the project's health most by name and state,
 *  how many more are not live, and the most serious colour among them; or that all are live. None while it has none.
 *  Feature environments are left out. */
export function environmentsAtAGlance(
  environments: DeployTarget[],
): { line: string; dot: LiveDotIntent | null } | null {
  const shown = mainEnvironments(environments).map((environment) => ({
    environment,
    status: environmentHealth(environment).status,
  }))
  if (shown.length === 0) return null
  const troubled = shown
    .filter(({ status }) => status.dot !== 'success')
    .sort((a, b) => environmentCost(b.environment) - environmentCost(a.environment))
  const [worst] = troubled
  if (!worst) return { line: 'All live', dot: 'success' }
  const more = troubled.length - 1
  const dot = SEVERITY.find((each) => troubled.some(({ status }) => status.dot === each)) ?? worst.status.dot
  return {
    line: `${worst.environment.name} ${worst.status.label.toLowerCase()}${more > 0 ? `, ${more} more` : ''}`,
    dot,
  }
}
