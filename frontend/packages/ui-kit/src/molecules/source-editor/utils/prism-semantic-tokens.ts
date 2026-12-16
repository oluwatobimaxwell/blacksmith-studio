import { hueOfTypes, SYNTAX_GROUPS } from '../../code-viewer/syntax-groups'
import { prismLines } from './prism-lines'

/** The semantic token types Monaco is told about: the plain text's, then each colour of the palette. */
export const SEMANTIC_LEGEND = {
  tokenTypes: ['plain', ...SYNTAX_GROUPS.map(({ hue }) => hue)],
  tokenModifiers: [] as string[],
}

const TYPE_INDEX = new Map(SEMANTIC_LEGEND.tokenTypes.map((type, index) => [type, index]))

/** The file as the viewer colours it, as Monaco's semantic tokens: five numbers a token (line and column from the
 *  last, length, type, no modifiers), whitespace left out. */
export function prismSemanticTokens(code: string, language: string): Uint32Array {
  const data: number[] = []
  let lastLine = 0
  let lastColumn = 0
  prismLines(code, language).forEach((line, lineIndex) => {
    let column = 0
    for (const token of line) {
      const length = token.content.length
      if (length > 0 && token.content.trim()) {
        const deltaLine = lineIndex - lastLine
        data.push(
          deltaLine,
          deltaLine === 0 ? column - lastColumn : column,
          length,
          TYPE_INDEX.get(hueOfTypes(token.types)) ?? 0,
          0,
        )
        lastLine = lineIndex
        lastColumn = column
      }
      column += length
    }
  })
  return new Uint32Array(data)
}
