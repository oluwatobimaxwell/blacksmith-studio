import { describe, expect, it } from 'vitest'
import type { Environment } from '@blacksmith/api'
import { branchSiteOf, designSite } from '../utils/design-sites'

const staging = { url: 'https://staging.example.com', frame: 'refused' } as const

describe('designSite', () => {
  it("should show a ticket only on its own branch's feature environment", () => {
    expect(designSite(true, 'https://s1.preview.example.com', staging)).toEqual({
      url: 'https://s1.preview.example.com',
      isRefused: false,
    })
    expect(designSite(true, '', staging)).toBeNull()
  })

  it("should show a chat's work on its branch's feature environment once it is live there", () => {
    expect(designSite(false, 'https://chat.preview.example.com', staging)).toEqual({
      url: 'https://chat.preview.example.com',
      isRefused: false,
    })
  })

  it('should say a branch failed only when its newest deploy failed and nothing of it is live', () => {
    const feature = (over: object) =>
      ({ taken_down_at: null, live: null, latest: { state: 'failed' }, ...over }) as unknown as Environment

    expect(branchSiteOf(feature({}))).toEqual({ url: '', isFailed: true })
    expect(branchSiteOf(feature({ live: { url: 'https://x.example.com' } }))).toEqual({
      url: 'https://x.example.com',
      isFailed: false,
    })
    expect(branchSiteOf(feature({ taken_down_at: '2026-12-01' }))).toEqual({ url: '', isFailed: false })
    expect(branchSiteOf(null)).toEqual({ url: '', isFailed: false })
  })

  it('should show other work on the test environment, saying when it refuses frames', () => {
    expect(designSite(false, '', staging)).toEqual({ url: 'https://staging.example.com', isRefused: true })
    expect(designSite(false, '', null)).toBeNull()
  })
})
