import { describe, expect, it } from 'vitest'
import { allowedOrigins } from './allowed-origins'

function script(src: string, allow?: string): HTMLScriptElement {
  const element = document.createElement('script')
  element.src = src
  if (allow) element.dataset.allowOrigin = allow
  return element
}

describe('allowedOrigins', () => {
  it('should answer the studio the script came from', () => {
    expect([...allowedOrigins(script('https://team.example.com/snip.js'))]).toEqual(['https://team.example.com'])
  })

  it('should add the studios the page lists, without trailing slashes', () => {
    const origins = allowedOrigins(
      script('https://team.example.com/snip.js', 'http://localhost:5176/  https://other.test'),
    )

    expect([...origins]).toEqual(['https://team.example.com', 'http://localhost:5176', 'https://other.test'])
  })

  it('should answer nobody without a script to read', () => {
    expect(allowedOrigins(null).size).toBe(0)
  })
})
