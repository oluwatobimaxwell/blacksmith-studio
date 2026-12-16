/** What a place on the map is: the repository, a top folder, a package or configuration file in one, the code's
 *  history, which secrets are looked for in too, or a deployed environment and a service it runs. */
type PlaceKind = 'repo' | 'area' | 'spot' | 'history' | 'environment' | 'service'

export interface MapPlace {
  id: string
  kind: PlaceKind
  label: string
  /** The folder or file; empty for the repository, its root area and its history. */
  path: string
  parentId: string | null
}

export const REPO_ID = 'repo'
export const HISTORY_ID = 'history'

export function areaId(path: string): string {
  return `area:${path}`
}

export function spotId(path: string): string {
  return `spot:${path}`
}

export function environmentId(name: string): string {
  return `env:${name}`
}

export function serviceId(environment: string, service: string): string {
  return `svc:${environment}/${service}`
}
