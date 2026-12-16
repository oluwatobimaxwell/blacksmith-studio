import { useEffect, useRef } from 'react'
import type { Block } from '@blocknote/core'
import { useCreateBlockNote } from '@blocknote/react'
import { sameBlocks } from './utils/same-blocks'

/** What a block editor shows: its blocks, or, for content that has none yet, markdown it builds them from. */
export interface BlockEditorContent {
  blocks: Block[] | null
  markdown: string
}

/** A change written in it: the blocks as they are now, and the same as markdown, for whatever reads text. */
export interface BlockEditorChange {
  blocks: Block[]
  markdown: string
}

interface Options {
  content: BlockEditorContent
  onChange: (change: BlockEditorChange) => void
  placeholder?: string
}

/** A BlockNote editor holding `content`. New content from outside (its first load, someone else's save) replaces
 *  what it shows without counting as a change or as a step to undo; each change written in it is handed to `onChange`
 *  with its markdown. Content equal to what it already shows is left alone, so the cursor stays where it is. */
export function useBlockEditor({ content, onChange, placeholder }: Options) {
  const editor = useCreateBlockNote({
    placeholders: placeholder ? { default: placeholder, emptyDocument: placeholder } : undefined,
  })
  const isApplying = useRef(false)
  const shownBlocks = useRef<Block[] | null | undefined>(undefined)
  const shownMarkdown = useRef<string | undefined>(undefined)
  const handOn = useRef(onChange)
  handOn.current = onChange

  useEffect(() => {
    const isShown = content.blocks
      ? content.blocks === shownBlocks.current || sameBlocks(content.blocks, editor.document)
      : content.markdown === shownMarkdown.current
    shownBlocks.current = content.blocks
    shownMarkdown.current = content.markdown
    if (isShown) return
    const next = content.blocks ?? editor.tryParseMarkdownToBlocks(content.markdown)
    isApplying.current = true
    editor.transact((tr) => {
      tr.setMeta('addToHistory', false)
      editor.replaceBlocks(editor.document, next.length ? next : [{ type: 'paragraph' }])
    })
    isApplying.current = false
  }, [editor, content.blocks, content.markdown])

  useEffect(
    () =>
      editor.onChange((changed) => {
        if (isApplying.current) return
        const blocks = changed.document
        const markdown = changed.blocksToMarkdownLossy(blocks)
        shownBlocks.current = blocks
        shownMarkdown.current = markdown
        handOn.current({ blocks, markdown })
      }),
    [editor],
  )

  return editor
}
