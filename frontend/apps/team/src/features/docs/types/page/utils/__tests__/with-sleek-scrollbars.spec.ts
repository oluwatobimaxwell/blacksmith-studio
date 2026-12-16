import { describe, expect, it } from 'vitest'
import { withSleekScrollbars } from '../with-sleek-scrollbars'

describe('withSleekScrollbars', () => {
  it("should put the scrollbar style first in the head, so the page's own styles still win", () => {
    const html = withSleekScrollbars('<html><head lang="en"><style>p{}</style></head><body></body></html>')

    expect(html.indexOf('scrollbar-width: thin')).toBeGreaterThan(html.indexOf('<head lang="en">'))
    expect(html.indexOf('scrollbar-width: thin')).toBeLessThan(html.indexOf('p{}'))
  })

  it('should put it before a fragment with no head', () => {
    expect(withSleekScrollbars('<h1>Rota</h1>')).toMatch(/^<style>[\s\S]*<\/style><h1>Rota<\/h1>$/)
  })
})
