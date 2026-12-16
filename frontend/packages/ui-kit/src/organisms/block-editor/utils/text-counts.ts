import type { AnyBlockEditor } from '../types'

export interface TextCounts {
  words: number
  characters: number
  selectedWords: number
  selectedCharacters: number
}

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length

/** How many words and characters a doc has, and how many of them are selected. */
export function textCounts(editor: AnyBlockEditor): TextCounts {
  const { doc, selection } = editor.prosemirrorState
  const all = doc.textBetween(0, doc.content.size, ' ', ' ')
  const selected = selection.empty ? '' : doc.textBetween(selection.from, selection.to, ' ', ' ')
  return {
    words: wordsIn(all),
    characters: all.length,
    selectedWords: wordsIn(selected),
    selectedCharacters: selected.length,
  }
}
