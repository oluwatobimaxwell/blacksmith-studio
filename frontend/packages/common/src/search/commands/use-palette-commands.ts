import { useMemo } from 'react'
import { composeHref } from '../../hooks'
import { useSearchScope } from '../hooks'
import { useSearchRoutes, type SearchRoutes } from '../search-routes'
import { matchCommands } from './match-commands'
import type { CommandSpec, CommandVerb, PaletteCommand } from './types'

/**
 * The commands available from where the reader is standing.
 *
 * Built with `buildPath` rather than `useBuildPath`: the palette is
 * mounted above every route, so `useParams` has nothing to read and
 * the ids have to come from `useSearchScope`, which walks the matches
 * instead.
 */
export function usePaletteCommands(input: string): PaletteCommand[] {
  const { workspaceId, projectId } = useSearchScope()
  const routes = useSearchRoutes()

  const available = useMemo(() => {
    if (!workspaceId) return []
    const params = { workspaceId, projectId }
    return [...resolve(routes.goto, 'goto', params, routes), ...resolve(routes.create, 'new', params, routes)]
  }, [workspaceId, projectId, routes])

  return useMemo(() => matchCommands(input, available), [input, available])
}

interface Scope {
  workspaceId: string
  projectId: string | undefined
}

function resolve(
  specs: CommandSpec[],
  verb: CommandVerb,
  { workspaceId, projectId }: Scope,
  { buildPath }: SearchRoutes,
): PaletteCommand[] {
  return specs.flatMap((spec) => {
    if (spec.needsProject && !projectId) return []
    const href = buildPath(spec.path, { workspaceId, projectId })
    return [
      {
        id: spec.id,
        verb,
        label: spec.label,
        href: spec.compose ? composeHref(href, spec.compose) : href,
        icon: spec.icon,
      },
    ]
  })
}
