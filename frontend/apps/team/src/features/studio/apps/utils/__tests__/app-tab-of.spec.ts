import { describe, expect, it } from 'vitest'
import type { ProjectApp } from '@blacksmith/api'
import { appTabOf } from '../app-tab-of'

function listed(app: string, chat: string | null = null): ProjectApp {
  const development =
    chat === null
      ? null
      : { developer: 'Ada', is_running: true, in_chat: true, chat: { id: chat, project: 'p1' }, source_app: null }
  return { id: app, app, outside: { development } } as unknown as ProjectApp
}

describe('appTabOf', () => {
  it("should open the chat's own dev install of an app it builds", () => {
    const apps = [listed('acme.savings'), listed('acme.savings.dev-1', 'other'), listed('acme.savings.dev-2', 's1')]

    expect(appTabOf(apps, 'acme.savings', 's1')).toBe('acme.savings.dev-2')
  })

  it('should open the app on for the project when the chat runs none of it', () => {
    expect(appTabOf([listed('acme.savings'), listed('acme.savings.dev-1', 'other')], 'acme.savings', 's1')).toBe(
      'acme.savings',
    )
  })

  it('should find no tab for an app with none', () => {
    expect(appTabOf([listed('acme.roadmap')], 'acme.savings', 's1')).toBeNull()
  })
})
