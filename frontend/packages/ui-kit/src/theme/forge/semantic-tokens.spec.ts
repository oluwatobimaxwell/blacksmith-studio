import { describe, expect, it } from 'vitest'
import { semanticTokens as classicTokens } from '../semantic-tokens'
import { resolveColorToken } from '../utils/resolve-color-token'
import { colors } from './colors'
import { semanticTokens } from './semantic-tokens'

const LITERAL = /^(#[0-9a-f]{6}|rgba\([^)]+\))$/i

describe('forge colour tokens', () => {
  it.each(Object.keys(classicTokens.colors))('should carry classic token %s over', (name) => {
    expect(semanticTokens.colors).toHaveProperty([name])
  })

  it.each(Object.keys(semanticTokens.colors))('should resolve %s to a literal colour in both modes', (name) => {
    expect(resolveColorToken(semanticTokens.colors, colors, name, 'light')).toMatch(LITERAL)
    expect(resolveColorToken(semanticTokens.colors, colors, name, 'dark')).toMatch(LITERAL)
  })
})
