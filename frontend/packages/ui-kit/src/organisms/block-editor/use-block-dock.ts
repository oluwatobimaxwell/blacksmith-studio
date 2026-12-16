import { createElement, useMemo, useState } from 'react'
import { getDefaultSlashMenuItems } from '@blocknote/core/extensions'
import { Check, Copy, Redo2, Type, Undo2 } from 'lucide-react'
import type { ActionMenuItem, ActionMenuOption } from '../../atoms/menu'
import { useToast } from '../../atoms/toast'
import { BLOCK_DOCK_GROUPS, type BlockDockInsert } from './utils/block-dock-groups'
import { BLOCK_EDITOR_FONTS, type BlockEditorFont } from './utils/block-editor-fonts'
import { textCounts, type TextCounts } from './utils/text-counts'
import type { AnyBlockEditor } from './types'

interface FontChoice {
  font: BlockEditorFont
  onFontChange: (font: BlockEditorFont) => void
}

/** What a doc's floating bar does to its editor: put in a table, media, a list or any other block where the cursor
 *  is (as '/' does); and, under more, the doc's word and character counts (read when it opens), its font, undo, redo
 *  and copying it as markdown. */
export function useBlockDock(editor: AnyBlockEditor, { font, onFontChange }: FontChoice) {
  const toast = useToast()
  const [counts, setCounts] = useState<TextCounts | null>(null)
  const slash = useMemo(
    () => new Map(getDefaultSlashMenuItems(editor).map((item) => [item.key as string, item])),
    [editor],
  )
  const run = (action: () => void) => () => {
    action()
    editor.focus()
  }
  const option = ({ key, icon }: BlockDockInsert): ActionMenuOption => ({
    label: slash.get(key)?.title ?? key,
    icon: createElement(icon, { size: 15, 'aria-hidden': true }),
    onClick: run(() => slash.get(key)?.onItemClick()),
  })
  const copyMarkdown = async () => {
    await navigator.clipboard.writeText(editor.blocksToMarkdownLossy())
    toast({ intent: 'success', title: 'Copied as Markdown' })
  }
  return {
    table: option(BLOCK_DOCK_GROUPS.table),
    media: BLOCK_DOCK_GROUPS.media.map(option),
    lists: BLOCK_DOCK_GROUPS.lists.map(option),
    blocks: BLOCK_DOCK_GROUPS.blocks.map(option),
    counts,
    readCounts: () => setCounts(textCounts(editor)),
    more: [
      {
        groupTitle: 'Font',
        items: BLOCK_EDITOR_FONTS.map((option) => ({
          label: createElement('span', { style: { fontFamily: option.family } }, option.label),
          icon: createElement(Type, { size: 15, 'aria-hidden': true }),
          command: option.value === font ? createElement(Check, { size: 14, 'aria-hidden': true }) : undefined,
          onClick: run(() => onFontChange(option.value)),
        })),
      },
      { divider: true },
      { label: 'Undo', icon: createElement(Undo2, { size: 15 }), onClick: run(() => editor.undo()) },
      { label: 'Redo', icon: createElement(Redo2, { size: 15 }), onClick: run(() => editor.redo()) },
      { label: 'Copy as Markdown', icon: createElement(Copy, { size: 15 }), onClick: () => void copyMarkdown() },
    ] satisfies ActionMenuItem[],
  }
}

export type BlockDockState = ReturnType<typeof useBlockDock>
