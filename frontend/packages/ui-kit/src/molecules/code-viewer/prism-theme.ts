import type { PrismTheme } from 'prism-react-renderer'
import { SYNTAX_GROUPS } from './syntax-groups'
import { VIVID_HUES, type SyntaxHues } from './syntax-hues'

/**
 * Syntax colours for the kit, as a `prism-react-renderer` theme.
 *
 * Hand-built rather than imported from the library's bundled themes
 * (`themes.github`, `themes.vsDark`, …). Those ship their own palettes
 * and their own backgrounds, so a code block styled with one would be
 * the single surface in the product that answers to a different colour
 * system — visibly foreign in either mode, and unable to follow the
 * kit's own light/dark switch.
 *
 * `backgroundColor` is deliberately left unset in both: the surface is
 * the caller's to own via a normal kit token, so the highlighter only
 * ever contributes foreground colours.
 *
 * The syntax hues are this file's own. Highlighting needs a spread of
 * distinguishable colours the kit does not define — its palette is a
 * neutral slate plus a near-black accent — so these are chosen to sit
 * calmly beside it rather than claimed to be derived from it. What is
 * shared is the discipline: muted, low-saturation, and legible in both
 * modes.
 */

const LIGHT_STYLES: PrismTheme['styles'] = [
  { types: ['comment', 'prolog', 'cdata'], style: { color: '#94a3b8', fontStyle: 'italic' } },
  { types: ['punctuation'], style: { color: '#64748b' } },
  { types: ['tag', 'keyword', 'selector', 'doctype'], style: { color: '#1d4ed8' } },
  { types: ['attr-name', 'property', 'variable'], style: { color: '#0f766e' } },
  { types: ['string', 'attr-value', 'char'], style: { color: '#b45309' } },
  { types: ['number', 'boolean', 'constant', 'symbol'], style: { color: '#be123c' } },
  { types: ['function', 'class-name'], style: { color: '#7c3aed' } },
  { types: ['operator', 'entity', 'url'], style: { color: '#475569' } },
  { types: ['deleted'], style: { color: '#b91c1c' } },
  { types: ['inserted'], style: { color: '#15803d' } },
]

const DARK_STYLES: PrismTheme['styles'] = [
  { types: ['comment', 'prolog', 'cdata'], style: { color: '#64748b', fontStyle: 'italic' } },
  { types: ['punctuation'], style: { color: '#94a3b8' } },
  { types: ['tag', 'keyword', 'selector', 'doctype'], style: { color: '#93c5fd' } },
  { types: ['attr-name', 'property', 'variable'], style: { color: '#5eead4' } },
  { types: ['string', 'attr-value', 'char'], style: { color: '#fcd34d' } },
  { types: ['number', 'boolean', 'constant', 'symbol'], style: { color: '#fda4af' } },
  { types: ['function', 'class-name'], style: { color: '#c4b5fd' } },
  { types: ['operator', 'entity', 'url'], style: { color: '#cbd5e1' } },
  { types: ['deleted'], style: { color: '#fca5a5' } },
  { types: ['inserted'], style: { color: '#86efac' } },
]

/**
 * The vivid palette, for a surface that is an editor: VS Code's own colours (see `syntax-hues`).
 *
 * The muted styles above are right where code is one element among
 * many — a snippet in a document, a block in a chat reply — and a
 * loud one would fight the prose around it. The codebase explorer is
 * the opposite case: the code is the entire screen, somebody is
 * reading it for half an hour, and it should read the way it does in
 * the editor they write it in.
 */
function vividStyles(hues: SyntaxHues): PrismTheme['styles'] {
  return SYNTAX_GROUPS.map(({ hue, types }) => ({ types: [...types], style: { color: hues[hue] } }))
}

/** Which set of syntax colours a viewer draws with. */
export type CodeViewerPalette = 'muted' | 'vivid'

const THEMES: Record<CodeViewerPalette, Record<'light' | 'dark', PrismTheme>> = {
  muted: {
    light: { plain: { color: '#0f172a' }, styles: LIGHT_STYLES },
    dark: { plain: { color: '#e2e8f0' }, styles: DARK_STYLES },
  },
  vivid: {
    light: { plain: { color: VIVID_HUES.light.plain }, styles: vividStyles(VIVID_HUES.light) },
    dark: { plain: { color: VIVID_HUES.dark.plain }, styles: vividStyles(VIVID_HUES.dark) },
  },
}

export function prismTheme(colorMode: 'light' | 'dark', palette: CodeViewerPalette = 'muted'): PrismTheme {
  return THEMES[palette][colorMode]
}
