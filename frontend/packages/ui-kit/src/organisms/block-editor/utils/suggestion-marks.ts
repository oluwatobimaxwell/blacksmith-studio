import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { AnyBlockEditor } from '../types'

/** The class on the new words a suggestion shows in the text; they are drawn, not written, so text searches skip them. */
export const SUGGESTED_INSERTION_CLASS = 'bs-suggested-insertion'
const SUGGESTED_REMOVAL_CLASS = 'bs-suggested-removal'

/** A suggested change as the text shows it: the words it would remove, by their DOM range, and the words it puts in. */
export interface SuggestionMark {
  key: string
  removal: Range
  insertion: string
}

const suggestionMarksKey = new PluginKey<DecorationSet>('bs-suggestion-marks')

/** Shows suggested changes in the doc without changing it: the words a change removes struck through, and the words it
 *  puts in just after them. Kept in step as the doc is edited, and replaced whenever `showSuggestionMarks` runs. */
export const suggestionMarksPlugin = new Plugin<DecorationSet>({
  key: suggestionMarksKey,
  state: {
    init: () => DecorationSet.empty,
    apply: (tr, set) => tr.getMeta(suggestionMarksKey) ?? set.map(tr.mapping, tr.doc),
  },
  props: { decorations: (state) => suggestionMarksKey.getState(state) },
})

/** Replaces the suggestions shown in the doc with these. */
export function showSuggestionMarks(editor: AnyBlockEditor, marks: SuggestionMark[]) {
  const view = editor.prosemirrorView
  if (!view) return
  const decorations = marks.flatMap(({ key, removal, insertion }) => {
    const from = view.posAtDOM(removal.startContainer, removal.startOffset)
    const to = view.posAtDOM(removal.endContainer, removal.endOffset)
    const struck = from < to ? [Decoration.inline(from, to, { class: SUGGESTED_REMOVAL_CLASS })] : []
    if (!insertion) return struck
    const words = () => {
      const span = document.createElement('span')
      span.className = SUGGESTED_INSERTION_CLASS
      span.textContent = insertion
      return span
    }
    return [...struck, Decoration.widget(to, words, { side: 1, ignoreSelection: true, key: `${key}:${insertion}` })]
  })
  view.dispatch(view.state.tr.setMeta(suggestionMarksKey, DecorationSet.create(view.state.doc, decorations)))
}
