import { describe, expect, it } from 'vitest'
import { appApiUrl } from '../utils/app-api-request'

const API = 'http://localhost:8011'

describe('appApiUrl', () => {
  it('should put a path under the app’s dated API', () => {
    expect(appApiUrl(API, '2026-12', 'tickets/?status=todo')).toBe(`${API}/api/apps/2026-12/tickets/?status=todo`)
    expect(appApiUrl(API, '2026-12', 'tickets/t1/comments/')).toBe(`${API}/api/apps/2026-12/tickets/t1/comments/`)
  })

  it('should refuse a path that leaves the API, however it is written', () => {
    for (const path of [
      '../users/',
      '%2e%2e/users/',
      'tickets/%2E%2E/%2e%2e/x',
      'https://evil.test/',
      '//evil.test/',
      '..',
    ])
      expect(appApiUrl(API, '2026-12', path)).toBeNull()
  })
})
