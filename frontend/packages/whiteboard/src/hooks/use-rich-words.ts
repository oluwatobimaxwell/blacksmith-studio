import { useEditor } from '@tiptap/react'
import { docToWords, wordsToDoc } from '../editing/words-doc'
import { WORDS_EXTENSIONS } from '../editing/words-extensions'
import { useFinishOnLeave } from './use-finish-on-leave'
import { useWordsEditor } from './use-words-editor'

/** The words being typed, as they look: an editor over them that keeps marks as it goes, Escape or pressing anywhere
 *  but the words and their bar to keep them, Tab to the next part where there are parts. Made again for each element
 *  or part typed into. */
export function useRichWords() {
  const words = useWordsEditor()
  const editor = useEditor(
    {
      extensions: WORDS_EXTENSIONS,
      content: wordsToDoc(words.text),
      onCreate: ({ editor }) => requestAnimationFrame(() => editor.commands.focus('end')),
      onUpdate: ({ editor }) => words.type(docToWords(editor.getJSON())),
      editorProps: {
        handleKeyDown: (_view, event) => {
          if (event.key === 'Escape') {
            words.finish()
            return true
          }
          if (event.key === 'Tab' && words.hasParts) {
            event.preventDefault()
            words.next(event.shiftKey)
            return true
          }
          return false
        },
      },
    },
    [words.element?.id, words.part],
  )
  useFinishOnLeave(!!words.element, words.finish)
  return { ...words, editor }
}
