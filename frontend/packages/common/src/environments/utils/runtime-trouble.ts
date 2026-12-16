import type { RuntimeHealth } from '@blacksmith/api'

/** What is wrong with what an environment serves, as its servers last reported: down or degraded, and why. */
export interface RuntimeTrouble {
  key: 'down' | 'degraded'
  detail: string
}

/** Its trouble while something is served and not all of it runs; null while it runs, or while nothing is served. */
export function runtimeTrouble(runtime: RuntimeHealth | null | undefined): RuntimeTrouble | null {
  if (runtime?.state === 'down' || runtime?.state === 'degraded') return { key: runtime.state, detail: runtime.detail }
  return null
}
