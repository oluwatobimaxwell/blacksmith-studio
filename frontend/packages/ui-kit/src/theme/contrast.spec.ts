import { describe, expect, it } from 'vitest'
import { contrastRatio } from './utils/contrast'
import { resolveColorToken, type ColorMode } from './utils/resolve-color-token'
import * as forge from './forge'
import * as sage from './sage'
import * as studio from './studio'

const MODES: ColorMode[] = ['light', 'dark']
const SURFACES = ['surface.canvas', 'surface.subtle', 'surface.paper', 'surface.raised']
const BODY_TEXT = ['ink', 'ink.subtle', 'ink.muted']
const STATUSES = ['success', 'warning', 'danger']

const THEMES = [
  ['forge', forge],
  ['sage', sage],
  ['studio', studio],
] as const

type Theme = (typeof THEMES)[number][1]

const CASES = THEMES.flatMap(([name, theme]) => MODES.map((mode) => [name, mode, theme] as const))

function hex(theme: Theme, name: string, mode: ColorMode): string {
  return resolveColorToken(theme.semanticTokens.colors, theme.colors, name, mode)
}

describe.each(CASES)('%s contrast in %s mode', (_name, mode, theme) => {
  const ratio = (fg: string, bg: string, m: ColorMode) => contrastRatio(hex(theme, fg, m), hex(theme, bg, m))

  describe.each(BODY_TEXT)('%s', (text) => {
    it.each(SURFACES)('should reach AA body contrast (4.5:1) on %s', (surface) => {
      expect(ratio(text, surface, mode)).toBeGreaterThanOrEqual(4.5)
    })
  })

  describe('ink.faint', () => {
    it.each(SURFACES)(
      'should reach AA large-text contrast (3:1) on %s, since it only sets large or secondary text',
      (surface) => {
        expect(ratio('ink.faint', surface, mode)).toBeGreaterThanOrEqual(3)
      },
    )
  })

  it.each([
    ['accent.contrast', 'accent'],
    ['action.contrast', 'action'],
    ['brand.contrast', 'brand'],
    ['brand.text', 'brand.soft'],
    ['ink', 'brand.tint'],
    ['ink.muted', 'brand.tint'],
  ])('should reach AA body contrast (4.5:1) for %s on %s', (fg, bg) => {
    expect(ratio(fg, bg, mode)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(SURFACES)('should reach AA body contrast (4.5:1) for brand links on %s', (surface) => {
    expect(ratio('brand', surface, mode)).toBeGreaterThanOrEqual(4.5)
  })

  describe.each(STATUSES)('%s', (status) => {
    it.each([`${status}.soft`, ...SURFACES])('should reach AA body contrast (4.5:1) on %s', (surface) => {
      expect(ratio(status, surface, mode)).toBeGreaterThanOrEqual(4.5)
    })
  })

  describe.each(['focus', 'brand'])('%s', (indicator) => {
    it.each(SURFACES)(
      'should reach AA non-text contrast (3:1) on %s, as a ring or indicator rather than text',
      (surface) => {
        expect(ratio(indicator, surface, mode)).toBeGreaterThanOrEqual(3)
      },
    )
  })
})
