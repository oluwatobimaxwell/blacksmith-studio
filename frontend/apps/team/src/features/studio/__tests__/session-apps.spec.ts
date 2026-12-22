import { describe, expect, it } from 'vitest'
import type { ProjectSession } from '@blacksmith/api'
import { sessionApps } from '../utils/session-apps'

describe('sessionApps', () => {
  it("should give a chat's apps", () => {
    const apps = [{ id: 'a1' }] as unknown as ProjectSession['apps']
    expect(sessionApps({ apps })).toBe(apps)
  })

  it('should give none for a session that came without them', () => {
    expect(sessionApps({} as Pick<ProjectSession, 'apps'>)).toEqual([])
  })
})
