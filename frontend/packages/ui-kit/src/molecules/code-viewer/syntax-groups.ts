import type { SyntaxHues } from './syntax-hues'

/** A colour of the vivid palette other than the plain text's. */
export type SyntaxHue = Exclude<keyof SyntaxHues, 'plain'>

/** Which of Prism's token types take which colour, for the vivid palette: VS Code's scopes for the same things, as
 *  near as Prism's types come. The one table both the viewer's Prism theme and the editor's Monaco theme are built
 *  from, so a token is the same colour in either. */
export const SYNTAX_GROUPS: ReadonlyArray<{ hue: SyntaxHue; types: readonly string[] }> = [
  { hue: 'comment', types: ['comment', 'prolog', 'cdata'] },
  { hue: 'punctuation', types: ['punctuation'] },
  { hue: 'keyword', types: ['keyword', 'boolean', 'nil', 'doctype', 'important', 'atrule'] },
  { hue: 'control', types: ['control'] },
  { hue: 'type', types: ['class-name', 'maybe-class-name', 'builtin'] },
  { hue: 'function', types: ['function'] },
  { hue: 'variable', types: ['property', 'property-access', 'variable', 'parameter'] },
  { hue: 'constant', types: ['constant'] },
  { hue: 'string', types: ['string', 'char', 'attr-value'] },
  { hue: 'number', types: ['number'] },
  { hue: 'regex', types: ['regex'] },
  { hue: 'tag', types: ['tag', 'selector'] },
  { hue: 'attribute', types: ['attr-name'] },
  { hue: 'operator', types: ['operator', 'entity', 'url'] },
  { hue: 'deleted', types: ['deleted'] },
  { hue: 'inserted', types: ['inserted'] },
]

const HUE_OF_TYPE = new Map(SYNTAX_GROUPS.flatMap(({ hue, types }) => types.map((type) => [type, hue] as const)))

/** The colour a token with Prism's `types` (outermost first, as `normalizeTokens` gives them) is drawn in: the last
 *  type that has one, as `prism-react-renderer` lets a later type's style win. */
export function hueOfTypes(types: readonly string[]): SyntaxHue | 'plain' {
  for (let i = types.length - 1; i >= 0; i--) {
    const hue = HUE_OF_TYPE.get(types[i] ?? '')
    if (hue) return hue
  }
  return 'plain'
}
