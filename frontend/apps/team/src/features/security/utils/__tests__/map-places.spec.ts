import { describe, expect, it } from 'vitest'
import { findingsAt } from '../findings-at'
import { mapPlaces } from '../map-places'
import { placeThreats } from '../place-threats'

const MAP = {
  files: 40,
  areas: [
    { path: 'frontend', files: 30, spots: [{ path: 'frontend/package-lock.json', kind: 'packages' as const }] },
    { path: '', files: 10, spots: [{ path: 'docker-compose.yml', kind: 'config' as const }] },
  ],
  more_areas: 0,
}
const dependency = { kind: 'dependency' as const, severity: 'critical' as const, path: 'frontend/package-lock.json' }
const secret = { kind: 'secret' as const, severity: 'high' as const, path: 'frontend/src/keys.ts' }
const gone = { kind: 'secret' as const, severity: 'medium' as const, path: 'old/creds.env' }
const findings = [dependency, secret, gone] as never[]

describe('mapPlaces', () => {
  it('should walk the repository, each area then its files, and the history last', () => {
    expect(mapPlaces(MAP, 'acme/app', []).map((place) => place.id)).toEqual([
      'repo',
      'area:frontend',
      'spot:frontend/package-lock.json',
      'area:',
      'spot:docker-compose.yml',
      'history',
    ])
  })

  it('should put each environment and its services after the areas, and live findings on them', () => {
    const live = {
      kind: 'infrastructure' as const,
      severity: 'high' as const,
      path: '',
      environment: 'Production',
      service: 'db',
    } as never
    const places = mapPlaces(
      { ...MAP, environments: [{ name: 'Production', kind: 'production', services: ['web'] }] },
      'acme/app',
      [live],
    )

    expect(places.map((place) => place.id).slice(-4)).toEqual([
      'env:Production',
      'svc:Production/web',
      'svc:Production/db',
      'history',
    ])
    expect(placeThreats([live], places).get('svc:Production/db')).toEqual({ count: 1, worst: 'high' })
  })

  it('should draw the areas of an old scan with no map from where its findings are', () => {
    expect(mapPlaces(undefined, 'acme/app', findings).map((place) => place.id)).toEqual([
      'repo',
      'area:frontend',
      'spot:frontend/package-lock.json',
      'area:old',
      'history',
    ])
  })
})

describe('placeThreats', () => {
  it('should pin a threat to its file, else its area, else the history', () => {
    const threats = placeThreats(findings, mapPlaces(MAP, 'acme/app', findings))

    expect(threats.get('spot:frontend/package-lock.json')).toEqual({ count: 1, worst: 'critical' })
    expect(threats.get('area:frontend')).toEqual({ count: 1, worst: 'high' })
    expect(threats.get('history')).toEqual({ count: 1, worst: 'medium' })
  })
})

describe('findingsAt', () => {
  it('should take in the files under an area, and everything at the repository', () => {
    const places = mapPlaces(MAP, 'acme/app', findings)

    expect(findingsAt(findings, places, 'area:frontend')).toHaveLength(2)
    expect(findingsAt(findings, places, 'repo')).toHaveLength(3)
  })
})
