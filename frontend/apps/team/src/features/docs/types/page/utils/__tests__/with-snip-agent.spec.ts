import { describe, expect, it } from 'vitest'
import { withSnipAgent } from '../with-snip-agent'

const TAG = '<script src="https://studio.test/snip.js" async></script>'

describe('withSnipAgent', () => {
  it("should load our snip script at the end of the page's body", () => {
    expect(withSnipAgent('<html><body><h1>Rota</h1></BODY></html>', 'https://studio.test')).toBe(
      `<html><body><h1>Rota</h1>${TAG}</BODY></html>`,
    )
  })

  it('should add it at the end of a fragment with no body', () => {
    expect(withSnipAgent('<h1>Rota</h1>', 'https://studio.test')).toBe(`<h1>Rota</h1>${TAG}`)
  })
})
