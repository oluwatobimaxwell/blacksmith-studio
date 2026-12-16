import { describe, expect, it } from 'vitest'
import { withServiceRows } from '../utils/config-service-rows'
import { rolloutSummary } from '../utils/rollout-summary'
import { serviceSummary } from '../utils/service-summary'
import { webServiceToggles, withWebService } from '../utils/web-service-toggles'

const row = (name: string, replicas = '') => ({ name, replicas, cpus: '', memory: '', ports: null, autoPorts: false })
const service = (name: string, port: number | null = null) => ({ name, port, ports: [], main_address: '', address: '' })

describe('withServiceRows', () => {
  it('should give each service of the file a row, keeping what a row already holds', () => {
    expect(withServiceRows([row('web', '3')], ['web', 'db'])).toEqual([row('web', '3'), row('db')])
  })

  it('should keep a row the file no longer names only while it holds something', () => {
    expect(withServiceRows([row('old', '2'), row('gone')], ['web'])).toEqual([row('web'), row('old', '2')])
  })
})

describe('webServiceToggles', () => {
  const file = [service('web', 3000), service('db')]

  it("should show the project's web services while the environment has none of its own", () => {
    const toggles = webServiceToggles(file, [], [{ service: 'web', port: 3000 }])

    expect(toggles.map((each) => [each.name, each.isOn, each.port])).toEqual([
      ['web', true, '3000'],
      ['db', false, ''],
    ])
  })

  it('should mark a service the web reaches that the file no longer names', () => {
    const toggles = webServiceToggles(file, [{ service: 'api', port: '8000' }], [])

    expect(toggles.find((each) => each.name === 'api')).toMatchObject({ isOn: true, port: '8000', isGone: true })
  })
})

describe('withWebService', () => {
  it("should start from the project's and put one on the web at its port", () => {
    expect(withWebService([], [{ service: 'web', port: 3000 }], 'api', true, '8000')).toEqual([
      { service: 'web', port: '3000' },
      { service: 'api', port: '8000' },
    ])
  })

  it('should change the port of one already on the web, keeping its place', () => {
    expect(
      withWebService(
        [
          { service: 'web', port: '3000' },
          { service: 'api', port: '8000' },
        ],
        [],
        'web',
        true,
        '4000',
      ),
    ).toEqual([
      { service: 'web', port: '4000' },
      { service: 'api', port: '8000' },
    ])
  })

  it('should take one off the web', () => {
    expect(
      withWebService(
        [
          { service: 'web', port: '3000' },
          { service: 'api', port: '8000' },
        ],
        [],
        'web',
        false,
        '',
      ),
    ).toEqual([{ service: 'api', port: '8000' }])
  })
})

describe('serviceSummary', () => {
  it('should say how a service runs here in one line', () => {
    expect(
      serviceSummary(
        { name: 'web', isOn: true, port: '3000', isGone: false },
        { name: 'web', replicas: '3', cpus: '1', memory: '512', ports: null, autoPorts: false },
      ),
    ).toBe('On the web at port 3000 · 3 replicas · 1 CPU · 512 MB')
    expect(serviceSummary(undefined, undefined)).toBe('Not on the web · 1 replica')
  })
})

describe('rolloutSummary', () => {
  it('should say what the defaults come to', () => {
    expect(rolloutSummary({ parallelism: '', delay: '', rollback: '', healthWait: '' })).toBe(
      'Replaces 1 at a time, with no wait between, pauses a failed update, does not wait for health',
    )
  })

  it('should say what the settings set come to', () => {
    expect(rolloutSummary({ parallelism: '2', delay: '10', rollback: 'yes', healthWait: '90' })).toBe(
      'Replaces 2 at a time, 10 seconds apart, rolls back a failed update, waits up to 90 seconds for health',
    )
  })
})
