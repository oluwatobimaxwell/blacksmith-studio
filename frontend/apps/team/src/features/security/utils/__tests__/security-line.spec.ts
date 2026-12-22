import { describe, expect, it } from 'vitest'
import type { SecurityOverview } from '@blacksmith/api'
import { scanSource } from '../scan-source'
import { securityLine } from '../security-line'

const GRADE = { letter: 'C', tone: 'warning', reason: '3 high issues open', next: '' } as const

describe('securityLine', () => {
  it('should say why the grade and when it was scanned, keeping what it read for the hover', () => {
    const overview = {
      repository: 'acme/app',
      scan_under_way: null,
      latest_scan: {
        status: 'succeeded',
        commit_sha: 'e07d5a1f00',
        created_at: new Date().toISOString(),
        ended_at: null,
      },
    } as unknown as SecurityOverview

    expect(securityLine(overview, GRADE)).toMatch(/^3 high issues open · Scanned [^·]+$/)
    expect(scanSource(overview)).toBe('acme/app at e07d5a1')
  })

  it('should leave out what it does not know', () => {
    const overview = { repository: null, scan_under_way: null, latest_scan: null } as unknown as SecurityOverview

    expect(securityLine(overview, GRADE)).toBe('3 high issues open · Not scanned yet')
    expect(scanSource(overview)).toBe('')
  })
})
