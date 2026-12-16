import { useEditorState, type Editor } from '@tiptap/react'
import { barAbove } from '../chrome/utils/bar-place'
import { WORD_MARKS, type WordMark } from '../elements/shared/inline-marks'
import type { WordLine } from '../elements/shared/word-lines'
import type { ControlProps } from '../registry/element-definition'
import { definitionOf } from '../registry/element-registry'
import { useBoardApi } from '../store/board-store-context'
import { elementActions } from '../store/element-actions'
import type { useWordsEditor } from './use-words-editor'

/** The bar over words being typed: where it floats, what the words where the caret is carry, and changing them, the
 *  element's own size and alignment included where its type has them. Every change keeps the typing going. */
export function useTextBar(editor: Editor, words: ReturnType<typeof useWordsEditor>) {
  const store = useBoardApi()
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      marks: Object.fromEntries(WORD_MARKS.map((mark) => [mark, current.isActive(mark)])) as Record<WordMark, boolean>,
      colour: current.getAttributes('colour').value as string | undefined,
      link: current.getAttributes('link').href as string | undefined,
      list: (current.isActive('bulletList') ? 'bullet' : current.isActive('orderedList') ? 'ordered' : undefined) as
        WordLine['list'] | undefined,
    }),
  })
  const { element, screenBox: box } = words
  const controls = (element && definitionOf(element.type)?.controls) ?? []
  const chain = () => editor.chain().focus()
  /** Back to typing once a menu or picker has closed, which hands focus back to its own button first. */
  const refocus = () => setTimeout(() => editor.commands.focus())
  const elementProps: ControlProps | null = element
    ? {
        elements: [element],
        actions: {
          ...elementActions(store),
          update: (edit) => {
            store.getState().change([edit(element)])
            refocus()
          },
        },
      }
    : null
  return {
    ...state,
    at: box ? barAbove({ x: box.x + box.w / 2, y: box.y }) : null,
    hasSize: controls.includes('textSize'),
    hasAlign: controls.includes('align'),
    elementProps,
    ink: words.look.ink,
    toggle: (mark: WordMark) => chain().toggleMark(mark).run(),
    /** Kept on the selected words without taking focus back from the picker, which stays open to try others. */
    setColour: (value: string | undefined) =>
      value ? editor.chain().setMark('colour', { value }).run() : editor.chain().unsetMark('colour').run(),
    refocus,
    setList: (list: WordLine['list']) => {
      if (list === 'bullet' && state.list !== 'bullet') chain().toggleBulletList().run()
      else if (list === 'ordered' && state.list !== 'ordered') chain().toggleOrderedList().run()
      else if (!list && state.list) chain().liftListItem('listItem').run()
      refocus()
    },
    setLink: (href: string | undefined) =>
      href
        ? chain().extendMarkRange('link').setLink({ href }).run()
        : chain().extendMarkRange('link').unsetLink().run(),
  }
}
