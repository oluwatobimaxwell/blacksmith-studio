import { createContext, useContext, type ReactNode } from 'react'
import type { SearchHit } from '../queries/search'
import type { FamilyLabels } from './utils/family-label'
import type { CommandSpec } from './commands/types'

/**
 * What the palette needs from the app it is mounted in: where each
 * command goes and where each hit opens. The API sends ids, never
 * paths, and routes are the app's business.
 */
export interface SearchRoutes {
  goto: CommandSpec[]
  create: CommandSpec[]
  buildPath(path: string, params: { workspaceId: string; projectId?: string }): string
  /** Null for a kind this app has nowhere to open; the palette leaves those hits out. */
  hitHref(hit: Pick<SearchHit, 'id' | 'kind' | 'trail'>): string | null
  /** The app's own names for a group, where they differ from the shared ones. */
  familyLabels?: FamilyLabels
}

const SearchRoutesContext = createContext<SearchRoutes | null>(null)

export function SearchRoutesProvider({ routes, children }: { routes: SearchRoutes; children: ReactNode }) {
  return <SearchRoutesContext.Provider value={routes}>{children}</SearchRoutesContext.Provider>
}

export function useSearchRoutes(): SearchRoutes {
  const routes = useContext(SearchRoutesContext)
  if (!routes) throw new Error('useSearchRoutes needs a SearchLayer above it')
  return routes
}
