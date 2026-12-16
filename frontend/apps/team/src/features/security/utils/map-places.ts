import type { ProjectMap } from '@blacksmith/api'
import { areaOf } from './area-of'
import { areaId, environmentId, HISTORY_ID, REPO_ID, serviceId, spotId, type MapPlace } from './map-place'
import type { SecurityFinding } from './security-finding'

/**
 * Every place the map draws, in the order the scanner walks them: the repository, each area followed by its spots,
 * each deployed environment followed by its services, and the history last. The scan's own map first; then any
 * lockfile a finding is in that the map left out, any environment or service a live finding is about, and, for a scan
 * from before maps were kept, the areas its findings are in.
 */
export function mapPlaces(
  map: ProjectMap | undefined,
  repository: string,
  findings: readonly SecurityFinding[],
): MapPlace[] {
  const areas = new Map<string, Map<string, MapPlace>>()
  const ensureArea = (path: string) => areas.get(path) ?? areas.set(path, new Map()).get(path)!
  for (const area of map?.areas ?? []) {
    const spots = ensureArea(area.path)
    area.spots.forEach((spot) => spots.set(spot.path, spotOf(spot.path)))
  }
  const environments = new Map((map?.environments ?? []).map((each) => [each.name, new Set(each.services)]))
  const hasMap = areas.size > 0
  for (const finding of findings) {
    if (finding.environment) {
      const services =
        environments.get(finding.environment) ??
        environments.set(finding.environment, new Set()).get(finding.environment)!
      if (finding.service) services.add(finding.service)
      continue
    }
    const area = areaOf(finding.path)
    if (finding.kind === 'dependency') {
      const spots = ensureArea(area)
      if (!spots.has(finding.path)) spots.set(finding.path, spotOf(finding.path))
    } else if (!hasMap) {
      ensureArea(area)
    }
  }
  return [
    { id: REPO_ID, kind: 'repo', label: repository, path: '', parentId: null },
    ...[...areas].flatMap(([path, spots]) => [
      { id: areaId(path), kind: 'area' as const, label: path || 'Repository root', path, parentId: REPO_ID },
      ...[...spots.values()],
    ]),
    ...[...environments].flatMap(([name, services]) => [
      { id: environmentId(name), kind: 'environment' as const, label: name, path: '', parentId: REPO_ID },
      ...[...services].map((service) => ({
        id: serviceId(name, service),
        kind: 'service' as const,
        label: service,
        path: '',
        parentId: environmentId(name),
      })),
    ]),
    { id: HISTORY_ID, kind: 'history', label: 'Code history', path: '', parentId: REPO_ID },
  ]
}

function spotOf(path: string): MapPlace {
  const area = areaOf(path)
  return {
    id: spotId(path),
    kind: 'spot',
    label: area ? path.slice(area.length + 1) : path,
    path,
    parentId: areaId(area),
  }
}
