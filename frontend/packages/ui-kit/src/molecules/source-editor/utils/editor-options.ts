import type { editor } from 'monaco-editor'
import { fonts } from '../../../theme/foundations'
import { CODE_GUTTER_PX, CODE_INSET_PX, CODE_LINE_HEIGHT_PX, codeGutterWidth } from '../../code-viewer/code-metrics'

/**
 * Where `CodeViewer` draws a file with lines that can be picked, which Monaco is set up below to match: the code
 * inset and past the gutter, line numbers ending a gap before it, a marked line's bar at the inset, at the viewer's
 * line height. So a file switching from one to the other keeps every character where it was. All from the viewer's
 * own metrics, so changing them moves both.
 */
const textLeft = CODE_INSET_PX + codeGutterWidth(true)
export const SOURCE_METRICS = {
  fontSize: 12,
  lineHeight: CODE_LINE_HEIGHT_PX,
  paddingTop: CODE_INSET_PX,
  numbersRight: textLeft - CODE_GUTTER_PX.gap,
  textLeft,
  rowInset: CODE_INSET_PX,
} as const

/** Monaco's own gutter, as measured: a glyph margin one line high, then five digits of the kit's mono at 12px. */
const MONACO_GLYPH_PX = CODE_LINE_HEIGHT_PX
const MONACO_NUMBERS_PX = 36

/** How far right of the viewer's Monaco ends its numbers; taken back with padding on them. */
const NUMBERS_NUDGE_PX = MONACO_GLYPH_PX + MONACO_NUMBERS_PX - SOURCE_METRICS.numbersRight

/** No more than a screen of lines is drawn while the editor loads. */
export const PLACEHOLDER_LINES = 120

/** What every editor in the kit shares: the kit's mono face at the viewer's size, no minimap, and room to breathe. */
export const EDITOR_OPTIONS: editor.IStandaloneEditorConstructionOptions = {
  fontFamily: fonts.mono,
  fontSize: SOURCE_METRICS.fontSize,
  lineHeight: SOURCE_METRICS.lineHeight,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  padding: { top: SOURCE_METRICS.paddingTop, bottom: SOURCE_METRICS.paddingTop },
  // The gutter that puts the code at `textLeft`: a glyph margin, five digits of line numbers, and what is left before
  // the code. Folding would add 16px of its own, so it is off.
  glyphMargin: true,
  lineNumbersMinChars: 5,
  lineDecorationsWidth: SOURCE_METRICS.textLeft - MONACO_GLYPH_PX - MONACO_NUMBERS_PX,
  folding: false,
  renderLineHighlight: 'line',
  smoothScrolling: true,
  stickyScroll: { enabled: false },
  overviewRulerBorder: false,
  fixedOverflowWidgets: true,
  // Coloured by Prism, as the viewer is: see `prism-colouring`. No indent guides, which the viewer does not draw.
  'semanticHighlighting.enabled': true,
  guides: { indentation: false },
}

/** Classes the editor's marked and focused lines take, drawn in the kit's own colours by `MARK_STYLES`. */
export const MARK_CLASS = { marked: 'kit-marked-line', markedBar: 'kit-marked-bar', focus: 'kit-focus-line' } as const

const success = 'var(--chakra-colors-success)'
const successSoft = 'var(--chakra-colors-success-soft)'
const inset = SOURCE_METRICS.rowInset

/** The marked and focused lines in the kit's colours, the bar where the viewer draws it, and the numbers where the
 *  viewer has them. */
export const MARK_STYLES = {
  [`.${MARK_CLASS.marked}`]: { background: successSoft },
  [`.${MARK_CLASS.markedBar}`]: {
    background: `linear-gradient(to right, transparent ${inset}px, ${success} ${inset}px, ${success} ${inset + 2}px, ${successSoft} ${inset + 2}px)`,
  },
  [`.${MARK_CLASS.focus}`]: { background: 'var(--chakra-colors-brand-soft)' },
  '.monaco-editor .margin-view-overlays .line-numbers': {
    paddingRight: `${NUMBERS_NUDGE_PX}px`,
    boxSizing: 'border-box',
  },
}
