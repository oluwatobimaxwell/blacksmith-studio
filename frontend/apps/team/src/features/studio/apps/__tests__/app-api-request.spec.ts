import { describe, expect, it } from 'vitest'
import { appApiRequestOf, appApiUrl } from '../utils/app-api-request'

const API = 'http://localhost:8011'

describe('appApiRequestOf', () => {
  it('should take a method Studio makes and a relative path', () => {
    expect(appApiRequestOf({ method: 'PATCH', path: 'tickets/t1/', body: { title: 'x' } })).toEqual({
      method: 'PATCH',
      path: 'tickets/t1/',
      body: { title: 'x' },
    })
  })

  it('should refuse other methods and absolute paths', () => {
    expect(appApiRequestOf({ method: 'DELETE', path: 'tickets/' })).toBeNull()
    expect(appApiRequestOf({ method: 'GET', path: '/api/users/' })).toBeNull()
    expect(appApiRequestOf({ method: 'GET', path: '' })).toBeNull()
    expect(appApiRequestOf(null)).toBeNull()
  })
})

describe('appApiUrl', () => {
  it('should put a path under the app’s dated API', () => {
    expect(appApiUrl(API, '2026-12', 'tickets/?status=todo')).toBe(`${API}/api/apps/2026-12/tickets/?status=todo`)
    expect(appApiUrl(API, '2026-12', 'tickets/t1/comments/')).toBe(`${API}/api/apps/2026-12/tickets/t1/comments/`)
  })

  it('should refuse a path that leaves the API, however it is written', () => {
    for (const path of ['../users/', '%2e%2e/users/', 'tickets/%2E%2E/%2e%2e/x', 'https://evil.test/', '//evil.test/', '..'])
      expect(appApiUrl(API, '2026-12', path)).toBeNull()
  })
})
