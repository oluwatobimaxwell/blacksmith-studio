import { describe, expect, it } from 'vitest'
import { TEAM_KIND } from '../team-kind'
import { isInApp, otherAppUrl } from '../utils'
import type { WorkspaceApp } from '../types'

const TEAM_APP: WorkspaceApp = { kinds: ['team'], setupKinds: [TEAM_KIND], otherAppUrl: 'https://app.example.dev/' }

describe('workspace app', () => {
  it("should hold only this app's kinds", () => {
    expect(isInApp(TEAM_APP, 'team')).toBe(true)
    expect(isInApp(TEAM_APP, 'hiring')).toBe(false)
    expect(isInApp(TEAM_APP, undefined)).toBe(false)
  })

  it('should put a page on the other app', () => {
    expect(otherAppUrl(TEAM_APP, '/w1/projects/p1/sprints')).toBe('https://app.example.dev/w1/projects/p1/sprints')
  })
})
