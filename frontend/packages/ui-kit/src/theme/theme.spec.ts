/**
 * The viewport-height contract.
 *
 * Not a token-resolution test — the kit's conventions rule those out,
 * and rightly. This pins our own configuration: that a full-height
 * surface still gets a height on a browser without `dvh`, and gets the
 * chrome-aware one on a browser with it.
 *
 * Worth pinning because the redundancy is the feature and reads like
 * dead weight. Deleting either half looks like a tidy-up: drop the
 * `100vh` and old browsers get no height at all, drop the `@supports`
 * block and mobile Safari crops the bottom of every call and
 * conversation again.
 */
import { describe, expect, it } from 'vitest'
import { sizes } from './foundations'
import { styles } from './styles'

/** The global block is a nested CSS-in-JS object; read it loosely. */
const global = styles.global as unknown as Record<string, Record<string, unknown>>

describe('the screen size token', () => {
  it('should resolve through the variable rather than a raw unit', () => {
    // A raw '100dvh' here would drop the fallback on the floor, since a
    // style prop carries one declaration and cannot hedge.
    expect(sizes.screen).toBe('var(--app-dvh)')
  })

  it('should declare 100vh as the value browsers without dvh get', () => {
    expect(global[':root']?.['--app-dvh']).toBe('100vh')
  })

  it('should upgrade to 100dvh where the browser supports it', () => {
    const supports = global['@supports (height: 100dvh)'] as Record<string, Record<string, unknown>> | undefined
    expect(supports?.[':root']?.['--app-dvh']).toBe('100dvh')
  })

  it('should give the body the same chrome-aware height', () => {
    expect(global.body?.minHeight).toBe('var(--app-dvh)')
  })
})
