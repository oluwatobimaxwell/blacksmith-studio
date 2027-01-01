import { describe, expect, it } from 'vitest'
import type { ProjectSandboxes } from '@blacksmith/api'
import { sandbox } from '@/features/studio/sandboxes/__tests__/sandbox-fixture'
import { sandboxHeadline } from '@/features/studio/sandboxes'
import { fullWords, sandboxCounts } from '../utils'

const usage = (over: Partial<ProjectSandboxes> = {}): ProjectSandboxes => ({
  in_use: 3,
  limit: 4,
  allowance: 4,
  is_full: false,
  sandboxes: [sandbox(), sandbox({ is_busy: true }), sandbox({ state: 'pending' })],
  ...over,
})

describe('sandbox usage', () => {
  it('should lead with how many are in use against the limit', () => {
    expect(sandboxHeadline(usage())).toEqual({ figure: '3 of 4 in use', aside: '1 free' })
    expect(sandboxHeadline(usage({ in_use: 4 })).aside).toBe('None free')
    expect(sandboxHeadline(usage({ limit: null, in_use: 1 }))).toEqual({ figure: '1 of 4 in use', aside: '3 free' })
  })

  it('should lead with the workspace allowance even when the server runs fewer', () => {
    expect(sandboxHeadline(usage({ limit: 2, in_use: 2 }))).toEqual({ figure: '2 of 4 in use', aside: 'None free' })
  })

  it('should count what the running ones do, leaving out none', () => {
    expect(sandboxCounts(usage())).toBe('1 working · 1 idle · 1 starting')
    expect(sandboxCounts(usage({ sandboxes: [sandbox()] }))).toBe('1 idle')
    expect(sandboxCounts(usage({ sandboxes: [] }))).toMatch(/^None running/)
  })

  it('should say a new turn waits while every one is in use', () => {
    expect(fullWords(usage({ in_use: 4, is_full: true })).description).toMatch(
      /^All 4 of this workspace's agent computers/,
    )
    expect(fullWords(usage({ limit: 1, in_use: 1, is_full: true, allowance: 1 })).description).toMatch(
      /one agent computer is running/,
    )
    expect(fullWords(usage({ limit: 2, in_use: 2, is_full: true })).description).toMatch(
      /^This server runs 2 at once and all are running/,
    )
  })
})
