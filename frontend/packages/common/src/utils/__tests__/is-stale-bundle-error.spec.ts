/**
 * Telling "you are one refresh behind" apart from "we broke
 * something". The two need different words and different buttons, and
 * the only evidence the browser hands over is the message.
 */
import { describe, expect, it } from 'vitest'
import { isStaleBundleError } from '../is-stale-bundle-error'

describe('isStaleBundleError', () => {
  it('should recognise the chunk a deploy took away', () => {
    // Chrome, on a tab that was open across a deploy and then
    // navigated to a lazily-loaded route.
    expect(
      isStaleBundleError(
        new TypeError('Failed to fetch dynamically imported module: ' + 'https://app.test/assets/challenges-B7dK2p.js'),
      ),
    ).toBe(true)
  })

  it('should recognise the other browsers saying the same thing', () => {
    expect(isStaleBundleError(new TypeError('error loading dynamically imported module'))).toBe(true)
    expect(isStaleBundleError(new TypeError('Importing a module script failed.'))).toBe(true)
  })

  it('should recognise a bundler that named the error instead', () => {
    const error = new Error('Loading chunk 42 failed.')
    error.name = 'ChunkLoadError'

    expect(isStaleBundleError(error)).toBe(true)
  })

  it('should not blame a deploy for an ordinary crash', () => {
    // Offering "reload, you are out of date" for a real bug sends the
    // reader round a loop that never fixes anything.
    expect(isStaleBundleError(new TypeError('x is not a function'))).toBe(false)
    expect(isStaleBundleError(new Error('Network request failed'))).toBe(false)
  })

  it('should survive being handed something that is not an error', () => {
    expect(isStaleBundleError(null)).toBe(false)
    expect(isStaleBundleError(undefined)).toBe(false)
    expect(isStaleBundleError('failed to fetch dynamically imported module')).toBe(true)
  })
})
