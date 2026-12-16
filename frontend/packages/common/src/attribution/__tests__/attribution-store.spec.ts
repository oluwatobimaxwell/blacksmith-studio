import { afterEach, describe, expect, it } from 'vitest'
import { captureAttribution, readAttribution } from '../attribution-store'

function visit(search: string) {
  window.history.replaceState(null, '', `/pricing${search}`)
}

afterEach(() => {
  document.cookie = 'bx_attribution=; Path=/; Max-Age=0'
  window.history.replaceState(null, '', '/')
})

describe('captureAttribution', () => {
  it('should keep the first visit that named a source and never overwrite it', () => {
    visit('?utm_source=newsletter&utm_campaign=launch')
    captureAttribution()
    visit('?utm_source=twitter')
    captureAttribution()

    expect(readAttribution()).toMatchObject({
      utm_source: 'newsletter',
      utm_campaign: 'launch',
      landing_path: '/pricing?utm_source=newsletter&utm_campaign=launch',
    })
  })

  it('should keep nothing for a direct visit, so a later campaign still gets the credit', () => {
    visit('')
    captureAttribution()
    expect(readAttribution()).toBeNull()

    visit('?utm_source=newsletter')
    captureAttribution()
    expect(readAttribution()?.utm_source).toBe('newsletter')
  })
})
