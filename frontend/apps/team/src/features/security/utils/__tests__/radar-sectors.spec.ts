import { describe, expect, it } from 'vitest'
import { mapPlaces } from '../map-places'
import { placeThreats } from '../place-threats'
import { radarClusters } from '../radar-clusters'
import { SEVERITY_RADIUS } from '../radar-geometry'
import { radarSectors, sectorAt, sectorOf } from '../radar-sectors'

const MAP = {
  files: 40,
  areas: [
    { path: 'frontend', files: 30, spots: [{ path: 'frontend/package-lock.json', kind: 'packages' as const }] },
    { path: '', files: 10, spots: [] },
  ],
  more_areas: 0,
}
const findings = [
  { kind: 'dependency', severity: 'low', path: 'frontend/package-lock.json' },
  { kind: 'dependency', severity: 'high', path: 'frontend/package-lock.json' },
  { kind: 'secret', severity: 'critical', path: 'old/creds.env' },
] as never[]
const places = mapPlaces(MAP, 'acme/app', findings)
const sectors = radarSectors(places, placeThreats(findings, places))

describe('radarSectors', () => {
  it('should give each folder and the history an equal slice, shared between the folder and its files', () => {
    expect(sectors.map(({ id, start, end }) => [id, start, end])).toEqual([
      ['area:frontend', 0, 120],
      ['area:', 120, 240],
      ['history', 240, 360],
    ])
    expect(sectors[0]!.slots.map(({ placeId, angle }) => [placeId, angle])).toEqual([
      ['area:frontend', 30],
      ['spot:frontend/package-lock.json', 90],
    ])
  })

  it('should count the threats anywhere in a slice, and its worst', () => {
    expect(sectors.map((sector) => sector.threats)).toEqual([
      { count: 2, worst: 'high' },
      { count: 0, worst: null },
      { count: 1, worst: 'critical' },
    ])
  })

  it('should find the slice under the sweep and the slice a place is in', () => {
    expect(sectorAt(sectors, 250)).toBe('history')
    expect(sectorOf(sectors, 'spot:frontend/package-lock.json')).toBe('area:frontend')
    expect(sectorOf(sectors, null)).toBeNull()
  })
})

describe('radarClusters', () => {
  it("should cluster each place's threats, worst first, as far out as the worst of them is mild", () => {
    const clusters = radarClusters(sectors, places, placeThreats(findings, places), findings)
    expect(clusters.map(({ placeId, angle, distance }) => [placeId, angle, distance])).toEqual([
      ['spot:frontend/package-lock.json', 90, SEVERITY_RADIUS.high],
      ['history', 300, SEVERITY_RADIUS.critical],
    ])
    expect(clusters[0]!.findings.map((finding) => finding.severity)).toEqual(['high', 'low'])
  })
})
