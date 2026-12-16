import { describe, expect, it } from 'vitest'
import { firstChange } from '../first-change'

const page = (body: string) => `<html><head><title>T</title></head><body>${body}</body></html>`

describe('firstChange', () => {
  it('should name nothing when the body is the same', () => {
    expect(firstChange(page('<h1>Hi</h1>'), page('<h1>Hi</h1>'))).toBeNull()
  })

  it('should name the deepest element the change is in', () => {
    const before = page('<header>Top</header><main><section><p>One</p><p>Two</p></section></main>')
    const after = page('<header>Top</header><main><section><p>One</p><p>Three</p></section></main>')
    expect(firstChange(before, after)).toBe('body > :nth-child(2) > :nth-child(1) > :nth-child(2)')
  })

  it('should name an element the agent added', () => {
    expect(firstChange(page('<h1>Hi</h1>'), page('<h1>Hi</h1><footer>Bye</footer>'))).toBe('body > :nth-child(2)')
  })

  it('should name an element put in place of another', () => {
    expect(firstChange(page('<h1>Hi</h1><p>x</p>'), page('<h1>Hi</h1><ul><li>x</li></ul>'))).toBe(
      'body > :nth-child(2)',
    )
  })

  it('should name the parent an element was taken out of', () => {
    expect(firstChange(page('<main><p>a</p><p>b</p></main>'), page('<main><p>a</p></main>'))).toBe(
      'body > :nth-child(1)',
    )
  })
})
