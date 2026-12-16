import { useMemo } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useBlockDock, useBlockEditor, useBlockFollow, useDocMap } from '@blacksmith/ui-kit'
import { useArtifactAgent } from '../../../hooks/use-artifact-agent'
import { useArtifactDraft } from '../../../hooks/use-artifact-draft'
import { useAskAgentBox } from '../../../hooks/use-ask-agent-box'
import { DOC_DRAFT } from '../../../utils/doc-draft'
import { useDocByline } from './use-doc-byline'
import { useDocStarters } from './use-doc-starters'
import { useDocFont } from './use-doc-font'
import { useDocComments } from '../comments/hooks/use-doc-comments'

/** A doc written in place: its title and summary, and its body in the block editor, as a draft that saves itself. The
 *  body saves as blocks with its markdown beside them; a doc that has only markdown gets its blocks built when it
 *  opens, saved with its first change. A save made elsewhere, such as the agent's, reaches the body while the person
 *  is not writing in it; its byline; its font; its map of headings; the floating bar's block tools; and asking the
 *  agent for a change, from the bar or in a comment on selected text, which it answers in the comment's thread; and
 *  the agent at work on it, the view following it to each part it changes. */
export function useDocEditor(doc: ProjectDocument, onAskAgent?: (request: string) => void) {
  const editing = useArtifactDraft(doc, DOC_DRAFT)
  const { blocks, body } = editing.draft
  const content = useMemo(() => ({ blocks, markdown: body }), [blocks, body])
  const editor = useBlockEditor({
    content,
    onChange: (change) => editing.change({ blocks: change.blocks, body: change.markdown }),
    placeholder: "Write, or press '/' for blocks",
  })
  const ask = useAskAgentBox(onAskAgent)
  const byline = useDocByline(doc)
  const font = useDocFont(doc)
  const dock = useBlockDock(editor, { font: font.font, onFontChange: font.setFont })
  const map = useDocMap(editor)
  const worker = useArtifactAgent(doc)
  useBlockFollow(editor, content, worker.isWorking, map.jump)
  const comments = useDocComments(doc, editor, map.scrollRef, onAskAgent)
  const starters = useDocStarters(ask)
  const isEmpty = editing.draft.body.trim() === ''
  return {
    draft: editing.draft,
    change: editing.change,
    editor,
    font: font.font,
    dock,
    map,
    ask,
    comments,
    byline,
    isEmpty,
    starters,
    worker,
  }
}
