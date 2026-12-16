import type { Environment } from '@blacksmith/api'

const KINDS: Record<string, string> = { staging: 'Staging', production: 'Production' }

/** What an environment is called on the page: "Staging", or a feature environment's branch. */
export function environmentName(environment: Pick<Environment, 'kind' | 'branch' | 'label'>): string {
  return KINDS[environment.kind] ?? (environment.branch || environment.label)
}
