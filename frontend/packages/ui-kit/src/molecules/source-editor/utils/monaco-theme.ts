import type { editor } from 'monaco-editor'
import { SYNTAX_GROUPS } from '../../code-viewer/syntax-groups'
import { VIVID_HUES, type SyntaxHues } from '../../code-viewer/syntax-hues'
import type { EditorChrome } from './editor-chrome'

export const KIT_THEME = { light: 'kit-light', dark: 'kit-dark' } as const

const bare = (hex: string) => hex.replace('#', '')

/** Prism's colours, by the semantic token types `prism-colouring` gives every token; then Monaco's own grammars'
 *  tokens in the same palette, for the files Prism is not asked to colour (past its size limit, or with no grammar)
 *  and the moment before Prism's colours arrive. */
function rules(hues: SyntaxHues): editor.ITokenThemeRule[] {
  return [
    { token: 'plain', foreground: bare(hues.plain) },
    ...SYNTAX_GROUPS.map(({ hue }) => ({ token: hue, foreground: bare(hues[hue]) })),
    { token: '', foreground: bare(hues.plain) },
    { token: 'comment', foreground: bare(hues.comment) },
    { token: 'delimiter', foreground: bare(hues.punctuation) },
    { token: 'keyword', foreground: bare(hues.keyword) },
    { token: 'tag', foreground: bare(hues.tag) },
    { token: 'type', foreground: bare(hues.type) },
    { token: 'identifier.function', foreground: bare(hues.function) },
    { token: 'attribute.name', foreground: bare(hues.attribute) },
    { token: 'variable', foreground: bare(hues.variable) },
    { token: 'string', foreground: bare(hues.string) },
    { token: 'attribute.value', foreground: bare(hues.string) },
    { token: 'number', foreground: bare(hues.number) },
    { token: 'regexp', foreground: bare(hues.regex) },
    { token: 'operator', foreground: bare(hues.operator) },
  ]
}

/** The editor in the kit's colours: the page's canvas and greys, and the viewer's vivid syntax hues. */
export function kitMonacoTheme(mode: 'light' | 'dark', chrome: EditorChrome): editor.IStandaloneThemeData {
  return {
    base: mode === 'dark' ? 'vs-dark' : 'vs',
    inherit: true,
    rules: rules(VIVID_HUES[mode]),
    colors: {
      'editor.background': chrome.background,
      'editorGutter.background': chrome.background,
      'editor.foreground': VIVID_HUES[mode].plain,
      'editorLineNumber.foreground': chrome.lineNumber,
      'editorLineNumber.activeForeground': chrome.activeLineNumber,
      'editor.lineHighlightBackground': chrome.line,
      'editor.lineHighlightBorder': chrome.line,
      'editor.selectionBackground': chrome.selection,
      'editorWidget.border': chrome.border,
      'diffEditor.insertedLineBackground': chrome.marked,
      'diffEditor.insertedTextBackground': chrome.marked,
    },
  }
}
