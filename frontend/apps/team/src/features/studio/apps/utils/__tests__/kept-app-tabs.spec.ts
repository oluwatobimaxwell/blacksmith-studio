import { describe, expect, it } from 'vitest'
import type { ProjectApp } from '@blacksmith/api'
import { appTabNamesOf, keptAppTabsOf, sameAppTabNames } from '../kept-app-tabs'

const app = (key: string, label: string, isDev = false) =>
  ({
    app: key,
    outside: {
      group: { label, icon: 'code' },
      profile: { logo_url: isDev ? '' : 'https://app.test/logo.png' },
      development: isDev ? {} : null,
    },
  }) as unknown as ProjectApp

describe('kept app tabs', () => {
  it("should keep each app's tab name and icon by its page, a dev install's marked", () => {
    expect(appTabNamesOf([app('acme.timer', 'Timer'), app('acme.timer.dev-1', 'Timer', true)])).toEqual({
      'acme.timer': { label: 'Timer', icon: 'code', logoUrl: 'https://app.test/logo.png' },
      'acme.timer.dev-1': { label: 'Timer (dev)', icon: 'code', logoUrl: '' },
    })
  })

  it('should draw the tabs from the kept names for the chat', () => {
    const [tab] = keptAppTabsOf({ 'acme.timer': { label: 'Timer', icon: 'code' } }, 'session')
    expect(tab).toMatchObject({ value: 'acme.timer', label: 'Timer', shows: ['session'] })
  })

  it('should find the same names the same, so nothing is written again', () => {
    expect(sameAppTabNames({ a: { label: 'A', icon: 'x' } }, { a: { label: 'A', icon: 'x' } })).toBe(true)
    expect(sameAppTabNames({ a: { label: 'A', icon: 'x' } }, { a: { label: 'B', icon: 'x' } })).toBe(false)
  })
})
