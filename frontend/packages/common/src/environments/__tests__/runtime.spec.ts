import { describe, expect, it } from 'vitest'
import { skippedLine } from '../../log-viewer/skipped-line'
import { mergeRuntime } from '../../queries/deployments/merge-runtime'
import { containerServices } from '../tabs/deployment/utils/container-services'
import {
  containerHealth,
  containerStatus,
  containerSummary,
  containerUptime,
} from '../tabs/deployment/utils/container-status'
import { logLineService } from '../tabs/deployment/utils/log-line-service'
import { serviceFilterOptions } from '../tabs/deployment/utils/service-filter-options'
import { serviceNetwork } from '../tabs/deployment/utils/service-network'
import { reachLine, servicesByReach } from '../tabs/deployment/utils/service-reach'

const read = (lines: string[], cursor: number, skipped = 0) => ({
  containers: [],
  lines,
  cursor,
  skipped,
  is_server_online: true,
  reported_at: null,
})

describe('mergeRuntime', () => {
  it('should add the new lines after the ones already read', () => {
    expect(mergeRuntime(read(['a', 'b'], 2), read(['c'], 3)).lines).toEqual(['a', 'b', 'c'])
  })

  it('should start over when the server started its logs afresh', () => {
    expect(mergeRuntime(read(['a', 'b'], 2), read(['x'], 1)).lines).toEqual(['x'])
  })

  it('should mark where lines were let go before they were read', () => {
    expect(mergeRuntime(read(['a'], 1), read(['e'], 5, 3)).lines).toEqual(['a', skippedLine(3), 'e'])
  })
})

describe('containerStatus', () => {
  it('should put a failing health check before running', () => {
    expect(containerStatus({ state: 'running', health: 'unhealthy' })).toEqual({ dot: 'danger', label: 'Unhealthy' })
    expect(containerStatus({ state: 'running', health: '' })).toEqual({ dot: 'success', label: 'Running' })
  })

  it('should call an exited container stopped and say nothing of its uptime', () => {
    expect(containerStatus({ state: 'exited', health: '' }).label).toBe('Stopped')
    expect(containerUptime({ state: 'exited', started_at: '2026-11-18T10:00:00Z' })).toBe('')
  })

  it('should leave out an uptime Docker gave no real time for', () => {
    expect(containerUptime({ state: 'running', started_at: '0001-01-01T00:00:00Z' })).toBe('')
  })
})

describe('logLineService', () => {
  const services = ['web', 'api', 'web-admin']

  it('should name the service a line came from, with or without the project before it', () => {
    expect(logLineService('web-1  | 2026-11-18T10:00:00Z GET /', services)).toBe('web')
    expect(logLineService('shop-staging-api-2  | ready', services)).toBe('api')
  })

  it('should tell a service from another whose name ends the same', () => {
    expect(logLineService('web-admin-1  | up', services)).toBe('web-admin')
  })

  it('should name none for a line without a container', () => {
    expect(logLineService('Attaching to web-1, api-1', services)).toBe('')
  })
})

describe('containerServices', () => {
  it('should list each service once, in order', () => {
    expect(containerServices([{ service: 'web' }, { service: 'api' }, { service: 'web' }, { service: '' }])).toEqual([
      'web',
      'api',
    ])
  })
})

describe('containerHealth', () => {
  it('should say when a container has no health check', () => {
    expect(containerHealth({ health: '' })).toBe('No health check')
    expect(containerHealth({ health: 'healthy' })).toBe('Healthy')
  })
})

describe('serviceFilterOptions', () => {
  it('should count every line under all services and each line under its own', () => {
    expect(
      serviceFilterOptions(['web', 'api'], ['web', '', 'web']).map((option) => [option.value, option.count]),
    ).toEqual([
      ['', 3],
      ['web', 2],
      ['api', 0],
    ])
  })
})

describe('serviceNetwork', () => {
  const addresses = [{ service: 'web', url: 'https://shop.example.dev' }]

  it('should give a web service its address, published ports, and its name and ports inside', () => {
    const network = serviceNetwork({ service: 'web', ports: ['8080→3000/tcp'], exposed: ['3000/tcp'] }, addresses, [])
    expect(network).toEqual({ url: 'https://shop.example.dev', published: ['8080→3000/tcp'], internal: ['web:3000'] })
  })

  it('should fall back to the port set for a web service when the server does not say', () => {
    expect(
      serviceNetwork({ service: 'web', ports: [], exposed: [] }, addresses, [{ service: 'web', port: 3000 }]).internal,
    ).toEqual(['web:3000'])
    expect(serviceNetwork({ service: 'db', ports: [], exposed: [] }, addresses, []).internal).toEqual([])
  })
})

describe('containerSummary', () => {
  it('should say how a stopped container is without an uptime', () => {
    expect(containerSummary({ state: 'exited', health: '', started_at: '' })).toBe('Stopped · No health check')
  })
})

describe('servicesByReach', () => {
  const container = (name: string, service: string) => ({
    name,
    service,
    image: '',
    state: 'running',
    health: '',
    started_at: '',
    ports: [],
    exposed: [],
  })

  it('should put only a service with a web address outside, one with just a published port inside', () => {
    const web = container('shop-web-1', 'web')
    const db = container('shop-db-1', 'db')
    const cache = container('shop-cache-1', 'cache')
    const networks = new Map([
      [web.name, { url: 'https://shop.example.dev', published: [], internal: ['web:3000'] }],
      [db.name, { url: '', published: ['5432→5432/tcp'], internal: ['db:5432'] }],
      [cache.name, { url: '', published: [], internal: ['cache:6379'] }],
    ])

    const { outside, inside } = servicesByReach([web, db, cache], networks)

    expect([outside.map((each) => each.service), inside.map((each) => each.service)]).toEqual([
      ['web'],
      ['db', 'cache'],
    ])
    expect(reachLine(networks.get(web.name)!, 'web')).toBe('shop.example.dev')
    expect(reachLine(networks.get(cache.name)!, 'cache')).toBe('cache:6379')
  })
})
