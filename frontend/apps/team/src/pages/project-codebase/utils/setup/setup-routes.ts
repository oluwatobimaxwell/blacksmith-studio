import { cliRoute } from './cli-route'
import { cloneStep } from './clone-step'
import { manualRoute } from './manual-route'
import { readShape } from './parse-config'
import type { SetupRoute } from './types'

/**
 * The ways to get this project running, in the order they are
 * offered.
 *
 * Two for anything we scaffolded: the CLI, which is two commands, and
 * the same work written out for somebody who would rather not install
 * a global package. The CLI leads because it is the shorter one and
 * the one the project was built for.
 *
 * One for a repository somebody brought themselves, and it stops at
 * the clone. There is no config to read, so there is nothing true to
 * say about how it runs — and `blacksmith setup` on a project that is
 * not one would simply fail.
 */
export function setupRoutes(repoFullName: string | null | undefined, configJson: string | null): SetupRoute[] {
  const clone = cloneStep(repoFullName)
  const shape = readShape(configJson)

  if (!shape) return [{ id: 'cli', label: 'Get the code', steps: [clone] }]

  return [cliRoute(clone, shape), manualRoute(clone, shape)]
}

/** True when the repository told us what it is. */
export function isScaffold(configJson: string | null): boolean {
  return readShape(configJson) !== null
}
