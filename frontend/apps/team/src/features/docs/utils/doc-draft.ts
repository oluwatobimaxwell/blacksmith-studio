import { ContentOriginEnum, DocumentFormatEnum, type ProjectDocument } from '@blacksmith/api'
import { sameBlocks, type BlockEditorContent } from '@blacksmith/ui-kit'
import type { ArtifactDraftCodec } from './artifact-draft'

/** What is edited of a doc: its title and summary, its body as markdown, and its blocks; `null` blocks while it has
 *  only markdown (the agent's, or a doc from before blocks), which the editor builds them from. */
export interface DocDraft {
  title: string
  summary: string
  body: string
  blocks: BlockEditorContent['blocks']
}

const EMPTY_DRAFT: DocDraft = { title: '', summary: '', body: '', blocks: null }

/** The saved doc's blocks, when the editor wrote them; none when its markdown is the source. */
function savedBlocks(doc: ProjectDocument): DocDraft['blocks'] {
  const blocks = (doc.content as { blocks?: unknown } | undefined)?.blocks
  return doc.content_origin === ContentOriginEnum.NATIVE && Array.isArray(blocks)
    ? (blocks as DocDraft['blocks'])
    : null
}

function draftOf(doc: ProjectDocument | undefined): DocDraft {
  return doc
    ? { title: doc.title, summary: doc.summary ?? '', body: doc.body ?? '', blocks: savedBlocks(doc) }
    : EMPTY_DRAFT
}

function sameDraft(a: DocDraft, b: DocDraft): boolean {
  return a.title === b.title && a.summary === b.summary && a.body === b.body && sameBlocks(a.blocks, b.blocks)
}

export const DOC_DRAFT: ArtifactDraftCodec<DocDraft> = {
  format: DocumentFormatEnum.DOC,
  empty: EMPTY_DRAFT,
  of: draftOf,
  same: sameDraft,
  toSave: ({ title, summary, body, blocks }) => ({ title, summary, body, ...(blocks ? { content: { blocks } } : {}) }),
}
