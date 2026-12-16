/**
 * Sage is a token theme: a palette and token values over forge's
 * components and layer styles. Pinned so a restyle stays a token edit
 * rather than a fresh set of component overrides to keep in step.
 */
import { describe, expect, it } from 'vitest'
import * as forge from '../forge'
import * as sage from '.'

describe('the sage theme', () => {
  it('should share forge components and layer styles rather than override them', () => {
    expect(sage.components).toBe(forge.components)
    expect(sage.layerStyles).toBe(forge.layerStyles)
  })

  it.each(['card', 'card.hover', 'bubble', 'float'])('should restyle the %s shadow through its token', (name) => {
    const shadows = sage.semanticTokens.shadows as Record<string, unknown>
    const forgeShadows = forge.semanticTokens.shadows as Record<string, unknown>
    expect(shadows[name]).toBeDefined()
    expect(shadows[name]).not.toEqual(forgeShadows[name])
  })
})
